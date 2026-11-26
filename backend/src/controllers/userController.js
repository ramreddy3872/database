const bcrypt = require('bcrypt');
const { pool } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const {
  isValidEmail,
  parsePositiveInt,
  sanitizeString,
  VALID_ROLES,
  VALID_USER_STATUSES,
} = require('../utils/validators');

const BCRYPT_ROUNDS = 10;
const USER_PUBLIC_FIELDS = 'id, name, email, role, status, department, created_at, updated_at';

async function getAllUsers(req, res, next) {
  try {
    const search = sanitizeString(req.query.search, 120);
    const role = sanitizeString(req.query.role, 20).toLowerCase();
    const status = sanitizeString(req.query.status, 20).toLowerCase();

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(name LIKE ? OR email LIKE ? OR department LIKE ?)');
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    if (role && VALID_ROLES.has(role)) {
      conditions.push('role = ?');
      params.push(role);
    }

    if (status && VALID_USER_STATUSES.has(status)) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [users] = await pool.execute(
      `SELECT ${USER_PUBLIC_FIELDS} FROM users ${whereClause} ORDER BY created_at DESC, id DESC`,
      params
    );

    return res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    return next(error);
  }
}

async function getUserById(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new AppError('Invalid user ID.', 400);
    }

    const [rows] = await pool.execute(
      `SELECT ${USER_PUBLIC_FIELDS} FROM users WHERE id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

async function createUser(req, res, next) {
  try {
    const name = sanitizeString(req.body.name, 120);
    const email = sanitizeString(req.body.email, 191).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const role = sanitizeString(req.body.role, 20).toLowerCase() || 'staff';
    const status = sanitizeString(req.body.status, 20).toLowerCase() || 'active';
    const department = sanitizeString(req.body.department, 100) || null;

    if (!name || name.length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }
    if (!VALID_ROLES.has(role)) {
      throw new AppError('Invalid role specified.', 400);
    }
    if (!VALID_USER_STATUSES.has(status)) {
      throw new AppError('Invalid status specified.', 400);
    }

    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      throw new AppError('A user with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password_hash, role, status, department)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, email, passwordHash, role, status, department]
    );

    const [rows] = await pool.execute(
      `SELECT ${USER_PUBLIC_FIELDS} FROM users WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new AppError('Invalid user ID.', 400);
    }

    const [existingRows] = await pool.execute('SELECT id, email FROM users WHERE id = ?', [userId]);
    if (existingRows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    const name = sanitizeString(req.body.name, 120);
    const email = sanitizeString(req.body.email, 191).toLowerCase();
    const role = sanitizeString(req.body.role, 20).toLowerCase();
    const status = sanitizeString(req.body.status, 20).toLowerCase();
    const department =
      req.body.department === undefined ? undefined : sanitizeString(req.body.department, 100) || null;
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (!VALID_ROLES.has(role)) {
      throw new AppError('Invalid role specified.', 400);
    }
    if (!VALID_USER_STATUSES.has(status)) {
      throw new AppError('Invalid status specified.', 400);
    }
    if (password && password.length < 6) {
      throw new AppError('New password must be at least 6 characters long.', 400);
    }

    const [duplicateEmail] = await pool.execute(
      'SELECT id FROM users WHERE email = ? AND id <> ?',
      [email, userId]
    );
    if (duplicateEmail.length > 0) {
      throw new AppError('Another user is already using this email address.', 409);
    }

    const fields = ['name = ?', 'email = ?', 'role = ?', 'status = ?'];
    const params = [name, email, role, status];

    if (department !== undefined) {
      fields.push('department = ?');
      params.push(department);
    }

    if (password) {
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      fields.push('password_hash = ?');
      params.push(passwordHash);
    }

    params.push(userId);

    await pool.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);

    const [updatedRows] = await pool.execute(
      `SELECT ${USER_PUBLIC_FIELDS} FROM users WHERE id = ?`,
      [userId]
    );

    return res.json({
      success: true,
      message: 'User updated successfully.',
      data: updatedRows[0],
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteUser(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      throw new AppError('Invalid user ID.', 400);
    }

    if (req.user && req.user.id === userId) {
      throw new AppError('You cannot delete your own active session account.', 400);
    }

    const [existingRows] = await pool.execute('SELECT id FROM users WHERE id = ?', [userId]);
    if (existingRows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    await pool.execute('DELETE FROM users WHERE id = ?', [userId]);

    return res.json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
