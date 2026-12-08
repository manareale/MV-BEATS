import pool from '../../config/database.js';

export async function listFavorites(profileId, lastSync) {
  let sql = `SELECT f.id, f.song_id AS songId, f.is_deleted AS isDeleted, f.created_at AS createdAt,
                    s.title, s.cover_uri AS coverUri, s.audio_url AS audioUrl, s.duration, a.name AS artist
             FROM favorites f
             JOIN songs s ON s.id = f.song_id
             JOIN artists a ON a.id = s.artist_id
             WHERE f.profile_id = ?`;
  const params = [profileId];
  if (lastSync) {
    sql += ' AND f.created_at > ?';   // à remplacer par updated_at
    params.push(lastSync);
  } else {
    sql += ' AND f.is_deleted = 0';
  }
  sql += ' ORDER BY f.created_at DESC';
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function addFavorite(profileId, songId) {
  const [song] = await pool.query('SELECT id FROM songs WHERE id = ? AND is_active = 1', [songId]);
  if (song.length === 0) return null;

  // Si le favori existe déjà (même supprimé logiquement), on le réactive : pas de doublon
  await pool.query(
    `INSERT INTO favorites (profile_id, song_id) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE is_deleted = 0`,
    [profileId, songId]
  );
  const [rows] = await pool.query(
    'SELECT id, song_id AS songId FROM favorites WHERE profile_id = ? AND song_id = ?',
    [profileId, songId]
  );
  return rows[0];
}

export async function removeFavorite(profileId, songId) {
  const [result] = await pool.query(
    'UPDATE favorites SET is_deleted = 1 WHERE profile_id = ? AND song_id = ? AND is_deleted = 0',
    [profileId, songId]
  );
  return result.affectedRows > 0;
}