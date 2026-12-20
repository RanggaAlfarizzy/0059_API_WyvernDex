const express = require('express');
const pool = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/series?search=
router.get('/', verifyToken, async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const [rows] = await pool.query(
      'SELECT id, title, release_year, description FROM game_series WHERE title LIKE ? ORDER BY release_year ASC',
      [`%${search}%`]
    );
    return res.status(200).json(rows);
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

module.exports = router;