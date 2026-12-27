const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

// Semua endpoint loadout khusus HUNTER
router.use(verifyToken, authorizeRoles('HUNTER'));

// GET /api/loadouts?search=
router.get('/', async (req, res) => {
    try {
        const { search } = req.query;
        let query = `
            SELECT l.id, l.user_id, l.monster_id, m.name AS monster_name,
                   l.loadout_name, l.recommended_weapon, l.item_pouch_list,
                   l.canteen_food_buff, l.updated_at
            FROM hunt_loadouts l
            JOIN monsters m ON l.monster_id = m.id
            WHERE l.user_id = ?
        `;
        const params = [req.user.id];

        if (search) {
            query += ` AND (l.loadout_name LIKE ? OR m.name LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }

        query += ` ORDER BY l.updated_at DESC`;
        const [rows] = await pool.query(query, params);
        return res.status(200).json(rows);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memuat daftar loadout.', error: err.message });
    }
});

// POST /api/loadouts
router.post('/', async (req, res) => {
    try {
        const {
            monster_id, loadout_name, recommended_weapon,
            item_pouch_list, canteen_food_buff
        } = req.body;

        if (!monster_id || !loadout_name || !recommended_weapon || !item_pouch_list || !canteen_food_buff) {
            return res.status(400).json({ message: 'Semua kolom loadout wajib diisi.' });
        }

        const [result] = await pool.query(
            `INSERT INTO hunt_loadouts
             (user_id, monster_id, loadout_name, recommended_weapon, item_pouch_list, canteen_food_buff)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [req.user.id, monster_id, loadout_name, recommended_weapon, item_pouch_list, canteen_food_buff]
        );

        const [newRow] = await pool.query(
            `SELECT l.id, l.user_id, l.monster_id, m.name AS monster_name,
                    l.loadout_name, l.recommended_weapon, l.item_pouch_list,
                    l.canteen_food_buff, l.updated_at
             FROM hunt_loadouts l
             JOIN monsters m ON l.monster_id = m.id
             WHERE l.id = ?`,
            [result.insertId]
        );

        return res.status(201).json(newRow[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal menambahkan preset loadout.', error: err.message });
    }
});

// PUT /api/loadouts/:id
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const {
            monster_id, loadout_name, recommended_weapon,
            item_pouch_list, canteen_food_buff
        } = req.body;

        if (!monster_id || !loadout_name || !recommended_weapon || !item_pouch_list || !canteen_food_buff) {
            return res.status(400).json({ message: 'Semua kolom loadout wajib diisi.' });
        }

        const [result] = await pool.query(
            `UPDATE hunt_loadouts
             SET monster_id = ?, loadout_name = ?, recommended_weapon = ?,
                 item_pouch_list = ?, canteen_food_buff = ?
             WHERE id = ? AND user_id = ?`,
            [monster_id, loadout_name, recommended_weapon, item_pouch_list, canteen_food_buff, id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Loadout tidak ditemukan atau bukan milik Anda.' });
        }

        const [updated] = await pool.query(
            `SELECT l.id, l.user_id, l.monster_id, m.name AS monster_name,
                    l.loadout_name, l.recommended_weapon, l.item_pouch_list,
                    l.canteen_food_buff, l.updated_at
             FROM hunt_loadouts l
             JOIN monsters m ON l.monster_id = m.id
             WHERE l.id = ?`,
            [id]
        );

        return res.status(200).json(updated[0]);
    } catch (err) {
        return res.status(500).json({ message: 'Gagal memperbarui preset loadout.', error: err.message });
    }
});

// DELETE /api/loadouts/:id
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query(
            'DELETE FROM hunt_loadouts WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Loadout tidak ditemukan atau bukan milik Anda.' });
        }

        return res.status(200).json({ message: 'Preset loadout berhasil dihapus.' });
    } catch (err) {
        return res.status(500).json({ message: 'Gagal menghapus preset loadout.', error: err.message });
    }
});

module.exports = router;