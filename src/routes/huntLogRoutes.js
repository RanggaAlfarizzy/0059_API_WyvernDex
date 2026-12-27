const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const TIME_REGEX = /^\d{2}:\d{2}$/;
const VALID_STATUS = ['SLAYED', 'CAPTURED'];

// GET /api/hunt-logs?search= (ADMIN lihat semua, HUNTER milik sendiri)
router.get('/', verifyToken, async (req, res) => {
    try {
        const { search } = req.query;
        let query = `
            SELECT hl.id, hl.user_id, u.username, hl.monster_id, m.name AS monster_name,
                   hl.weapon_used, hl.clear_time, hl.hunt_status,
                   hl.strategy_notes, hl.local_proof_image_path, hl.hunted_at
            FROM hunt_logs hl
            JOIN users u ON hl.user_id = u.id
            JOIN monsters m ON hl.monster_id = m.id
            WHERE 1=1
        `;
        const params = [];

        if (req.user.role !== 'ADMIN') {
            query += ` AND hl.user_id = ?`;
            params.push(req.user.id);
        }

        if (search) {
            query += ` AND (m.name LIKE ? OR hl.weapon_used LIKE ? OR u.username LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        query += ` ORDER BY hl.hunted_at DESC`;
        const [rows] = await pool.query(query, params);
        return res.status(200).json(rows);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memuat jurnal berburu.', error: err.message });
    }
});

module.exports = router;