import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ erreur: 'Non authentifié' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erreur: 'Jeton invalide ou expiré' });
  }
}

export const requireRole = (role) => (req, res, next) =>
  req.user?.role?.toUpperCase() === role.toUpperCase()
    ? next()
    : res.status(403).json({ erreur: 'Accès refusé' });