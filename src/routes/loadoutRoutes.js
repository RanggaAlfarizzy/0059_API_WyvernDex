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

module.exports = router;