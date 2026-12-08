import pool from '../../config/database.js';

export async function listProfiles(userId) {
  const [rows] = await pool.query(
    'SELECT id, name, avatar_uri AS avatarUri, created_at AS createdAt FROM profiles WHERE user_id = ?',
    [userId]
  );
  return rows;
}

export async function createProfile(userId, name, avatarUri) {
  const [result] = await pool.query(
    'INSERT INTO profiles (user_id, name, avatar_uri) VALUES (?, ?, ?)',
    [userId, name, avatarUri ?? null]
  );
  return { id: result.insertId, name, avatarUri: avatarUri ?? null };
}