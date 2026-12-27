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

// POST /api/monsters (ADMIN Only)
router.post('/', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const {
            series_id, name, species_type, element_weakness,
            ailment_weakness, habitat, danger_level, image_url
        } = req.body;

        if (!series_id || !name || !species_type || !element_weakness || !ailment_weakness || !habitat) {
            return res.status(400).json({ message: 'Semua kolom wajib diisi.' });
        }

        const level = Number(danger_level);
        if (isNaN(level) || level < 1 || level > 10) {
            return res.status(400).json({ message: 'danger_level harus bernilai antara 1 hingga 10.' });
        }

        const [result] = await pool.query(
            `INSERT INTO monsters
             (series_id, name, species_type, element_weakness, ailment_weakness, habitat, danger_level, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [series_id, name, species_type, element_weakness, ailment_weakness, habitat, level, image_url || null]
        );

        const [newRow] = await pool.query(
            `SELECT m.*, gs.title AS series_title
             FROM monsters m
             JOIN game_series gs ON m.series_id = gs.id
             WHERE m.id = ?`,
            [result.insertId]
        );

        return res.status(201).json(newRow[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal menambahkan monster.', error: err.message });
    }
});

// PUT /api/monsters/:id (ADMIN Only)
router.put('/:id', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;
        const {
            series_id, name, species_type, element_weakness,
            ailment_weakness, habitat, danger_level, image_url
        } = req.body;

        const level = Number(danger_level);
        if (isNaN(level) || level < 1 || level > 10) {
            return res.status(400).json({ message: 'danger_level harus bernilai antara 1 hingga 10.' });
        }

        const [result] = await pool.query(
            `UPDATE monsters
             SET series_id = ?, name = ?, species_type = ?, element_weakness = ?,
                 ailment_weakness = ?, habitat = ?, danger_level = ?, image_url = ?
             WHERE id = ?`,
            [series_id, name, species_type, element_weakness, ailment_weakness, habitat, level, image_url || null, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Monster tidak ditemukan.' });
        }

        const [updated] = await pool.query(
            `SELECT m.*, gs.title AS series_title
             FROM monsters m
             JOIN game_series gs ON m.series_id = gs.id
             WHERE m.id = ?`,
            [id]
        );

        return res.status(200).json(updated[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memperbarui monster.', error: err.message });
    }
});

// DELETE /api/monsters/:id (ADMIN Only)
router.delete('/:id', verifyToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM monsters WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Monster tidak ditemukan.' });
        }

        return res.status(200).json({ message: 'Monster berhasil dihapus.' });
    } catch (err) {
        return res.status(500).json({ message: 'Gagal menghapus monster.', error: err.message });
    }
});

module.exports = router;