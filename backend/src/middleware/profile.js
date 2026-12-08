import pool from '../config/database.js';

export async function requireProfile(req, res, next) {
  try {
    const profileId = Number(req.headers['x-profile-id']);
    if (!profileId) return res.status(400).json({ erreur: 'En-tête X-Profile-Id manquant' });

    const [rows] = await pool.query(
      'SELECT id FROM profiles WHERE id = ? AND user_id = ?',
      [profileId, req.user.id]
    );
    if (rows.length === 0) return res.status(403).json({ erreur: 'Profil non autorisé' });

    req.profileId = profileId;
    next();
  } catch (e) { next(e); }
}