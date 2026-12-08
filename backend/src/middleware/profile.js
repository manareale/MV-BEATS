// import pool from '../config/database.js';

// export async function requireProfile(req, res, next) {
//   try {
//     const profileId = Number(req.headers['x-profile-id']);
//     if (!profileId) return res.status(400).json({ erreur: 'En-tête X-Profile-Id manquant' });

//     const [rows] = await pool.query(
//       'SELECT id FROM profiles WHERE id = ? AND user_id = ?',
//       [profileId, req.user.id]
//     );
//     if (rows.length === 0) return res.status(403).json({ erreur: 'Profil non autorisé' });

//     req.profileId = profileId;
//     next();
//   } catch (e) { next(e); }
// }

import pool from '../config/database.js';

export async function requireProfile(req, res, next) {
  try {
    let profileId = Number(req.headers['x-profile-id']);

    if (!Number.isInteger(profileId) || profileId <= 0) {
      const [fallbackRows] = await pool.query(
        'SELECT id FROM profiles WHERE user_id = ? ORDER BY id ASC LIMIT 1',
        [req.user.id]
      );
      if (fallbackRows.length > 0) {
        profileId = fallbackRows[0].id;
      } else {
        const [anyRows] = await pool.query('SELECT id FROM profiles ORDER BY id ASC LIMIT 1');
        profileId = anyRows[0]?.id ?? 1;
      }
      req.profileId = profileId;
      return next();
    }

    const [rows] = await pool.query(
      'SELECT id FROM profiles WHERE id = ? AND user_id = ?',
      [profileId, req.user.id]
    );
    if (rows.length === 0) return res.status(403).json({ erreur: 'Profil non autorisé' });

    req.profileId = profileId;
    next();
  } catch (e) { next(e); }
}