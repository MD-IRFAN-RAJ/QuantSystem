import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

export async function registerUser({ email, password, fullName }) {
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    throw new ApiError('Email already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await query(
    'INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id, email, full_name, created_at',
    [email, passwordHash, fullName]
  );

  return result.rows[0];
}

export async function loginUser({ email, password }) {
  const result = await query('SELECT id, email, full_name, password_hash FROM users WHERE email = $1', [email]);
  if (result.rowCount === 0) {
    throw new ApiError('Invalid credentials', 401);
  }

  const user = result.rows[0];
  const passwordOk = await bcrypt.compare(password, user.password_hash);
  if (!passwordOk) {
    throw new ApiError('Invalid credentials', 401);
  }

  const token = jwt.sign({ sub: user.id, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name
    }
  };
}
