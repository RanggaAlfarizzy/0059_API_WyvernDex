const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

// GET /api/monsters?search=&series_id= (Semua Role)
router.get('/', verifyToken, async (req, res) => {
    try {
        const { search, series_id } = req.query;
        let query = `
            SELECT m.id, m.series_id, gs.title AS series_title, m.name,
                   m.species_type, m.element_weakness, m.ailment_weakness,
                   m.habitat, m.danger_level, m.image_url
            FROM monsters m
            JOIN game_series gs ON m.series_id = gs.id
            WHERE 1=1
        `;
        const params = [];

        if (search) {
            query += ` AND (m.name LIKE ? OR m.element_weakness LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }

        if (series_id) {
            query += ` AND m.series_id = ?`;
            params.push(series_id);
        }

        query += ` ORDER BY m.id DESC`;
        const [rows] = await pool.query(query, params);
        return res.status(200).json(rows);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memuat daftar monster.', error: err.message });
    }
});

// GET /api/monsters/:id (Semua Role)
router.get('/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(
            `SELECT m.id, m.series_id, gs.title AS series_title, m.name,
                    m.species_type, m.element_weakness, m.ailment_weakness,
                    m.habitat, m.danger_level, m.image_url
             FROM monsters m
             JOIN game_series gs ON m.series_id = gs.id
             WHERE m.id = ?`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Monster tidak ditemukan.' });
        }

        return res.status(200).json(rows[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memuat detail monster.', error: err.message });
    }
});

module.exports = router;