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

// POST /api/hunt-logs (HUNTER Only)
router.post('/', verifyToken, authorizeRoles('HUNTER'), async (req, res) => {
    try {
        const {
            monster_id, weapon_used, clear_time,
            hunt_status, strategy_notes, local_proof_image_path
        } = req.body;

        if (!monster_id || !weapon_used || !clear_time || !hunt_status) {
            return res.status(400).json({ message: 'monster_id, weapon_used, clear_time, dan hunt_status wajib diisi.' });
        }

        if (!TIME_REGEX.test(clear_time)) {
            return res.status(400).json({ message: 'Format clear_time harus MM:SS (contoh: 08:45).' });
        }

        if (!VALID_STATUS.includes(hunt_status)) {
            return res.status(400).json({ message: 'hunt_status harus bernilai SLAYED atau CAPTURED.' });
        }

        const [result] = await pool.query(
            `INSERT INTO hunt_logs
             (user_id, monster_id, weapon_used, clear_time, hunt_status, strategy_notes, local_proof_image_path)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                monster_id,
                weapon_used,
                clear_time,
                hunt_status,
                strategy_notes || null,
                local_proof_image_path || null
            ]
        );

        const [newRow] = await pool.query(
            `SELECT hl.id, hl.user_id, u.username, hl.monster_id, m.name AS monster_name,
                    hl.weapon_used, hl.clear_time, hl.hunt_status,
                    hl.strategy_notes, hl.local_proof_image_path, hl.hunted_at
             FROM hunt_logs hl
             JOIN users u ON hl.user_id = u.id
             JOIN monsters m ON hl.monster_id = m.id
             WHERE hl.id = ?`,
            [result.insertId]
        );

        return res.status(201).json(newRow[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal menambahkan jurnal berburu.', error: err.message });
    }
});

// PUT /api/hunt-logs/:id (HUNTER Only)
router.put('/:id', verifyToken, authorizeRoles('HUNTER'), async (req, res) => {
    try {
        const { id } = req.params;
        const {
            monster_id, weapon_used, clear_time,
            hunt_status, strategy_notes, local_proof_image_path
        } = req.body;

        if (!monster_id || !weapon_used || !clear_time || !hunt_status) {
            return res.status(400).json({ message: 'monster_id, weapon_used, clear_time, dan hunt_status wajib diisi.' });
        }

        if (!TIME_REGEX.test(clear_time)) {
            return res.status(400).json({ message: 'Format clear_time harus MM:SS (contoh: 08:45).' });
        }

        if (!VALID_STATUS.includes(hunt_status)) {
            return res.status(400).json({ message: 'hunt_status harus bernilai SLAYED atau CAPTURED.' });
        }

        const [result] = await pool.query(
            `UPDATE hunt_logs
             SET monster_id = ?, weapon_used = ?, clear_time = ?,
                 hunt_status = ?, strategy_notes = ?, local_proof_image_path = ?
             WHERE id = ? AND user_id = ?`,
            [
                monster_id,
                weapon_used,
                clear_time,
                hunt_status,
                strategy_notes || null,
                local_proof_image_path || null,
                id,
                req.user.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Jurnal tidak ditemukan atau bukan milik Anda.' });
        }

        const [updated] = await pool.query(
            `SELECT hl.id, hl.user_id, u.username, hl.monster_id, m.name AS monster_name,
                    hl.weapon_used, hl.clear_time, hl.hunt_status,
                    hl.strategy_notes, hl.local_proof_image_path, hl.hunted_at
             FROM hunt_logs hl
             JOIN users u ON hl.user_id = u.id
             JOIN monsters m ON hl.monster_id = m.id
             WHERE hl.id = ?`,
            [id]
        );

        return res.status(200).json(updated[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memperbarui jurnal berburu.', error: err.message });
    }
});

// DELETE /api/hunt-logs/:id (HUNTER Only)
router.delete('/:id', verifyToken, authorizeRoles('HUNTER'), async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query(
            'DELETE FROM hunt_logs WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Jurnal tidak ditemukan atau bukan milik Anda.' });
        }

        return res.status(200).json({ message: 'Jurnal berburu berhasil dihapus.' });
    } catch (err) {
        return res.status(500).json({ message: 'Gagal menghapus jurnal berburu.', error: err.message });
    }
});

module.exports = router;