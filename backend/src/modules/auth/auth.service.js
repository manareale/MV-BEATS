import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../../config/database.js';

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(u) {
  return { id: u.id, email: u.email, displayName: u.display_name, role: (u.role || 'client').toUpperCase()};
}

export async function signUp(email, password, displayName) {
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) return null;

  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    "INSERT INTO users (email, password_hash, display_name, role) VALUES (?, ?, ?, 'client')",
    [email, hash, displayName]
  );
  const user = { id: result.insertId, email, display_name: displayName, role: 'CLIENT' };
  return { user: publicUser(user), token: signToken(user) };
}

export async function login(email, password) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  const u = rows[0];
  if (!u || !u.is_active) return null;
  if (!(await bcrypt.compare(password, u.password_hash))) return null;
  return { user: publicUser(u), token: signToken(u) };
}