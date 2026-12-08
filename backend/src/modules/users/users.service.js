import pool from '../../config/database.js';

export async function listUsers() {
  const [rows] = await pool.query(
    'SELECT id, email, display_name AS displayName, role, is_active AS isActive FROM users'
  );
  return rows;
}

export async function updateUser(id, displayName) {
  const [result] = await pool.query(
    'UPDATE users SET display_name = ? WHERE id = ?',
    [displayName, id]
  );
  return result.affectedRows > 0;
}