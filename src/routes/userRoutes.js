const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const VALID_ROLES = ['ADMIN', 'HUNTER'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// GET /api/users/profile (Semua Role)
router.get('/profile', verifyToken, async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT id, username, email, role, favorite_weapon, created_at
             FROM users
             WHERE id = ?`,
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
        }

        return res.status(200).json(rows[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memuat profil pengguna.', error: err.message });
    }
});

// PUT /api/users/profile (Semua Role)
router.put('/profile', verifyToken, async (req, res) => {
    try {
        const { username, favorite_weapon } = req.body;

        if (!username || !username.trim()) {
            return res.status(400).json({ message: 'Username tidak boleh kosong.' });
        }

        await pool.query(
            `UPDATE users
             SET username = ?, favorite_weapon = ?
             WHERE id = ?`,
            [username.trim(), favorite_weapon || 'Great Sword', req.user.id]
        );

        const [updated] = await pool.query(
            `SELECT id, username, email, role, favorite_weapon, created_at
             FROM users
             WHERE id = ?`,
            [req.user.id]
        );

        return res.status(200).json(updated[0]);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Username sudah digunakan.' });
        }
        return res.status(500).json({ message: 'Gagal memperbarui profil.', error: err.message });
    }
});

// GET /api/users?search= (ADMIN Only)
router.get('/', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const { search } = req.query;
        let query = `
            SELECT id, username, email, role, favorite_weapon, created_at
            FROM users
            WHERE 1=1
        `;
        const params = [];

        if (search) {
            query += ` AND (username LIKE ? OR email LIKE ? OR role LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        query += ` ORDER BY id DESC`;
        const [rows] = await pool.query(query, params);
        return res.status(200).json(rows);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memuat daftar pengguna.', error: err.message });
    }
});

module.exports = router;