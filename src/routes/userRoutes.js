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

// POST /api/users (ADMIN Only)
router.post('/', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const { username, email, password, role, favorite_weapon } = req.body;

        if (!username || !email || !password || !role) {
            return res.status(400).json({ message: 'username, email, password, dan role wajib diisi.' });
        }

        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({ message: 'Format email tidak valid.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password minimal 6 karakter.' });
        }

        if (!VALID_ROLES.includes(role)) {
            return res.status(400).json({ message: 'Role harus bernilai ADMIN atau HUNTER.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            `INSERT INTO users (username, email, password_hash, role, favorite_weapon)
             VALUES (?, ?, ?, ?, ?)`,
            [username.trim(), email.trim(), passwordHash, role, favorite_weapon || 'Great Sword']
        );

        const [newRow] = await pool.query(
            `SELECT id, username, email, role, favorite_weapon, created_at
             FROM users
             WHERE id = ?`,
            [result.insertId]
        );

        return res.status(201).json(newRow[0]);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Username atau email sudah terdaftar.' });
        }
        return res.status(500).json({ message: 'Gagal menambahkan pengguna.', error: err.message });
    }
});

// PUT /api/users/:id (ADMIN Only)
router.put('/:id', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;
        const { username, favorite_weapon, role } = req.body;

        if (!username || !role) {
            return res.status(400).json({ message: 'username dan role wajib diisi.' });
        }

        if (!VALID_ROLES.includes(role)) {
            return res.status(400).json({ message: 'Role harus bernilai ADMIN atau HUNTER.' });
        }

        const [result] = await pool.query(
            `UPDATE users
             SET username = ?, favorite_weapon = ?, role = ?
             WHERE id = ?`,
            [username.trim(), favorite_weapon || 'Great Sword', role, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
        }

        const [updated] = await pool.query(
            `SELECT id, username, email, role, favorite_weapon, created_at
             FROM users
             WHERE id = ?`,
            [id]
        );

        return res.status(200).json(updated[0]);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Username sudah digunakan.' });
        }
        return res.status(500).json({ message: 'Gagal memperbarui data pengguna.', error: err.message });
    }
});

// DELETE /api/users/:id (ADMIN Only)
router.delete('/:id', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;

        if (Number(id) === req.user.id) {
            return res.status(400).json({ message: 'Tidak dapat menghapus akun sendiri yang sedang aktif.' });
        }

        const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
        }

        return res.status(200).json({ message: 'Pengguna berhasil dihapus.' });
    } catch (err) {
        return res.status(500).json({ message: 'Gagal menghapus pengguna.', error: err.message });
    }
});

module.exports = router;