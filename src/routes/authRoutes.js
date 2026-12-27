const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateAccessToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, username: user.username },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, username: user.username },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, favorite_weapon } = req.body;
    if (!username || !email || !password || !favorite_weapon) {
      return res.status(400).json({ message: 'Semua kolom wajib diisi.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password minimal 6 karakter.' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      [email.trim(), username.trim()]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Username atau email sudah terdaftar.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password_hash, role, favorite_weapon) VALUES (?, ?, ?, ?, ?)',
      [username.trim(), email.trim(), passwordHash, 'HUNTER', favorite_weapon.trim()]
    );

    return res.status(201).json({
      message: 'Registrasi berhasil.',
      user: {
        id: result.insertId,
        username: username.trim(),
        email: email.trim(),
        role: 'HUNTER',
        favorite_weapon: favorite_weapon.trim(),
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

// POST /api/auth/login 
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi.' });
    }

    const [rows] = await pool.query(
      'SELECT id, username, email, password_hash, role, favorite_weapon, created_at FROM users WHERE email = ?',
      [email.trim()]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau kata sandi salah.' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email atau kata sandi salah.' });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    await pool.query('UPDATE users SET refresh_token = ? WHERE id = ?', [refreshToken, user.id]);

    return res.status(200).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        favorite_weapon: user.favorite_weapon,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

// POST /api/auth/refresh 
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ message: 'Refresh token tidak ditemukan.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Refresh token tidak valid atau kedaluwarsa.' });
    }

    const [rows] = await pool.query(
      'SELECT id, username, role, refresh_token FROM users WHERE id = ?',
      [decoded.id]
    );
    if (rows.length === 0 || rows[0].refresh_token !== refreshToken) {
      return res.status(401).json({ message: 'Sesi refresh token tidak valid.' });
    }

    const newAccessToken = generateAccessToken(rows[0]);
    return res.status(200).json({ accessToken: newAccessToken });
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

// POST /api/auth/logout
router.post('/logout', verifyToken, async (req, res) => {
  try {
    await pool.query('UPDATE users SET refresh_token = NULL WHERE id = ?', [req.user.id]);
    return res.status(200).json({ message: 'Logout berhasil.' });
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

module.exports = router;
