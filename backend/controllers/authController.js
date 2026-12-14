const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { JWT_SECRET } = require('../middleware/auth');
const { assertRequired } = require('../utils/helpers');

const login = asyncHandler(async (req, res) => {
  const { identifier, username, email, password } = req.body;
  const loginId = (identifier || username || email || '').trim();

  if (!loginId || !password) {
    throw new AppError('Username/email and password are required.', 400);
  }

  const [rows] = await pool.query(
    'SELECT user_id, username, full_name, email, password_hash, role, is_active FROM Users WHERE username = ? OR email = ?',
    [loginId, loginId]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid credentials. Please check your username and password.', 401);
  }

  const user = rows[0];
  if (!user.is_active) {
    throw new AppError('This account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid credentials. Please check your username and password.', 401);
  }

  await pool.query('UPDATE Users SET last_login = NOW() WHERE user_id = ?', [user.user_id]);

  const token = jwt.sign(
    { user_id: user.user_id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
  );

  res.json({
    token,
    user: {
      user_id: user.user_id,
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      role: user.role
    }
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }
  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters long.', 400);
  }

  const [rows] = await pool.query('SELECT password_hash FROM Users WHERE user_id = ?', [req.user.user_id]);
  if (rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE Users SET password_hash = ? WHERE user_id = ?', [hash, req.user.user_id]);
  res.json({ message: 'Password updated successfully.' });
});

const listUsers = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT user_id, username, full_name, email, role, is_active, last_login, created_at FROM Users ORDER BY user_id ASC'
  );
  res.json({ users: rows });
});

const createUser = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['username', 'full_name', 'email', 'password', 'role']);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const { username, full_name, email, password, role } = req.body;
  if (!['Administrator', 'Staff'].includes(role)) {
    throw new AppError('Role must be Administrator or Staff.', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    'INSERT INTO Users (username, full_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
    [username.trim(), full_name.trim(), email.trim(), passwordHash, role]
  );

  const [created] = await pool.query(
    'SELECT user_id, username, full_name, email, role, is_active, created_at FROM Users WHERE user_id = ?',
    [result.insertId]
  );

  res.status(201).json({ message: 'User account created.', user: created[0] });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const userId = Number(req.params.id);
  if (userId === req.user.user_id) {
    throw new AppError('You cannot deactivate your own active account.', 400);
  }
  const { is_active } = req.body;
  const [result] = await pool.query('UPDATE Users SET is_active = ? WHERE user_id = ?', [Boolean(is_active), userId]);
  if (result.affectedRows === 0) {
    throw new AppError('User not found.', 404);
  }
  res.json({ message: 'User status updated.' });
});

module.exports = {
  login,
  getMe,
  changePassword,
  listUsers,
  createUser,
  toggleUserStatus
};
