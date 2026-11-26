const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { getJwtSecret } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { isValidEmail, sanitizeString } = require('../utils/validators');

const BCRYPT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function register(req, res, next) {
  try {
    const name = sanitizeString(req.body.name, 120);
    const email = sanitizeString(req.body.email, 191).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const department = sanitizeString(req.body.department, 100) || null;
    // Public registration allows 'manager' or 'staff' (never self-escalated to 'admin').
    let role = sanitizeString(req.body.role, 20).toLowerCase() || 'manager';
    if (!['manager', 'staff'].includes(role)) {
      role = 'manager';
    }

    if (!name || name.length < 2) {
      throw new AppError('Full name must be at least 2 characters.', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }

    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password_hash, role, status, department)
       VALUES (?, ?, ?, ?, 'active', ?)`,
      [name, email, passwordHash, role, department]
    );

    const [rows] = await pool.execute(
      `SELECT id, name, email, role, status, department, created_at, updated_at
       FROM users WHERE id = ?`,
      [result.insertId]
    );

    const user = rows[0];
    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const email = sanitizeString(req.body.email, 191).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const [rows] = await pool.execute(
      `SELECT id, name, email, password_hash, role, status, department, created_at, updated_at
       FROM users WHERE email = ?`,
      [email]
    );

    if (rows.length === 0) {
      throw new AppError('Invalid email or password.', 401);
    }

    const userRow = rows[0];
    if (userRow.status !== 'active') {
      throw new AppError('Your account is inactive. Contact an administrator.', 403);
    }

    const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
    if (!passwordMatches) {
      throw new AppError('Invalid email or password.', 401);
    }

    const { password_hash: _removed, ...user } = userRow;
    const token = signToken(user);

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, name, email, role, status, department, created_at, updated_at
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      throw new AppError('User account not found.', 404);
    }

    return res.json({
      success: true,
      user: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  getCurrentUser,
};
