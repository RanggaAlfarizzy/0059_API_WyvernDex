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

module.exports = router;