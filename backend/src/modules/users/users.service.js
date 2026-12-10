
import bcrypt from 'bcrypt';
import pool from '../../config/database.js';

// ==========================================
// 1. RÉCUPÉRER LES UTILISATEURS
// ==========================================

export async function listUsers() {
  const [rows] = await pool.query(
    `SELECT
      id,
      email,
      display_name AS displayName,
      role,
      is_active AS isActive
    FROM users`
  );

  return rows;
}

// ==========================================
// 2. MODIFIER UN UTILISATEUR
// ==========================================

export async function updateUser(id, displayName) {
  const [result] = await pool.query(
    'UPDATE users SET display_name = ? WHERE id = ?',
    [displayName, id]
  );

  return result.affectedRows > 0;
}

// ==========================================
// 3. SUPPRIMER SON PROPRE COMPTE
// ==========================================

export async function deleteAccount(userId, password) {
  const id = Number(userId);

  // Valider l'identifiant du compte.
  if (!Number.isSafeInteger(id) || id <= 0) {
    return {
      success: false,
      reason: 'INVALID_USER',
    };
  }

  // Valider le mot de passe transmis.
  if (typeof password !== 'string' || !password.length) {
    return {
      success: false,
      reason: 'INVALID_PASSWORD',
    };
  }

  const connection = await pool.getConnection();

  try {
    // Démarrer une transaction MySQL.
    await connection.beginTransaction();

    // Récupérer et verrouiller le compte.
    const [rows] = await connection.query(
      `SELECT id, password_hash, role, is_active
       FROM users
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    const user = rows[0];

    // Vérifier que le compte existe et est actif.
    if (!user || !user.is_active) {
      await connection.rollback();

      return {
        success: false,
        reason: 'NOT_FOUND',
      };
    }

    // Seuls les comptes CLIENT peuvent être supprimés.
    // Le compte administrateur reste protégé.
    if (String(user.role).toUpperCase() !== 'CLIENT') {
      await connection.rollback();

      return {
        success: false,
        reason: 'ADMIN_PROTECTED',
      };
    }

    // Vérifier le mot de passe actuel.
    const validPassword = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!validPassword) {
      await connection.rollback();

      return {
        success: false,
        reason: 'INVALID_PASSWORD',
      };
    }

    // Récupérer tous les profils avant leur suppression.
    // Le frontend utilisera leurs identifiants
    // pour nettoyer les données SQLite.
    const [profiles] = await connection.query(
      `SELECT id
       FROM profiles
       WHERE user_id = ?
       FOR UPDATE`,
      [id]
    );

    const deletedProfileIds = profiles.map(
      (profile) => Number(profile.id)
    );

    // Supprimer définitivement le compte.
    // MySQL supprime automatiquement les données
    // associées grâce à ON DELETE CASCADE.
    const [result] = await connection.query(
      `DELETE FROM users
       WHERE id = ?
         AND role = 'CLIENT'
         AND is_active = 1`,
      [id]
    );

    if (result.affectedRows !== 1) {
      await connection.rollback();

      return {
        success: false,
        reason: 'NOT_FOUND',
      };
    }

    // Confirmer définitivement la transaction.
    await connection.commit();

    return {
      success: true,
      deletedUserId: id,
      deletedProfileIds,
    };

  } catch (error) {
    // Annuler la transaction en cas d'erreur.
    await connection.rollback();
    throw error;

  } finally {
    // Toujours libérer la connexion MySQL.
    connection.release();
  }
}
