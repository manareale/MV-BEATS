
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

// ==========================================
// 1. VÉRIFIER L'AUTHENTIFICATION
// ==========================================

export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  // Vérifier la présence du header Authorization.
  if (typeof authorization !== 'string') {
    return res.status(401).json({
      erreur: 'Non authentifié',
    });
  }

  // Vérifier le format Bearer <token>.
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({
      erreur: 'Jeton manquant ou invalide',
    });
  }

  const token = match[1];

  let payload;

  // Vérifier la signature et l'expiration du JWT.
  try {
    payload = jwt.verify(
      token,
      process.env.JWT_SECRET
    );
  } catch {
    return res.status(401).json({
      erreur: 'Jeton invalide ou expiré',
    });
  }

  // Vérifier l'identifiant contenu dans le JWT.
  const userId = Number(payload?.id);

  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    return res.status(401).json({
      erreur: 'Session invalide',
    });
  }

  try {
    // Vérifier que le compte existe toujours.
    const [rows] = await pool.query(
      `SELECT id, role, is_active
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    const user = rows[0];

    // Refuser les comptes supprimés.
    if (!user) {
      return res.status(401).json({
        erreur: 'Ce compte n’existe plus.',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    // Refuser les comptes désactivés.
    if (Number(user.is_active) !== 1) {
      return res.status(401).json({
        erreur: 'Ce compte est désactivé.',
        code: 'ACCOUNT_DISABLED',
      });
    }

    // Utiliser le rôle actuel provenant de MySQL,
    // plutôt que l'ancien rôle contenu dans le JWT.
    req.user = {
      ...payload,
      id: Number(user.id),
      role: String(user.role).toUpperCase(),
    };

    return next();

  } catch (error) {
    // Une erreur MySQL doit être traitée comme
    // une erreur serveur, pas une session invalide.
    return next(error);
  }
}

// ==========================================
// 2. VÉRIFIER LES AUTORISATIONS
// ==========================================

export const requireRole = (role) => (req, res, next) => {
  const currentRole = String(
    req.user?.role ?? ''
  ).toUpperCase();

  const requiredRole = String(role).toUpperCase();

  if (currentRole !== requiredRole) {
    return res.status(403).json({
      erreur: 'Accès refusé',
    });
  }

  return next();
};
