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

// POST /api/series 
router.post('/', verifyToken, requireRole('ADMIN'), async (req, res) => {
  try {
    const { title, release_year, description } = req.body;
    const year = Number(release_year);

    if (!title || !release_year || Number.isNaN(year) || year < 1990 || year > 2100) {
      return res.status(400).json({ message: 'Judul dan tahun rilis valid wajib diisi.' });
    }

    const [result] = await pool.query(
      'INSERT INTO game_series (title, release_year, description) VALUES (?, ?, ?)',
      [title.trim(), year, description ? description.trim() : null]
    );

    return res.status(201).json({
      id: result.insertId,
      title: title.trim(),
      release_year: year,
      description: description ? description.trim() : null,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

// PUT /api/series/:id
router.put('/:id', verifyToken, requireRole('ADMIN'), async (req, res) => {
  try {
    const { title, release_year, description } = req.body;
    const year = Number(release_year);

    if (!title || !release_year || Number.isNaN(year) || year < 1990 || year > 2100) {
      return res.status(400).json({ message: 'Judul dan tahun rilis valid wajib diisi.' });
    }

    const [result] = await pool.query(
      'UPDATE game_series SET title = ?, release_year = ?, description = ? WHERE id = ?',
      [title.trim(), year, description ? description.trim() : null, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Seri game tidak ditemukan.' });
    }

    return res.status(200).json({ message: 'Seri game berhasil diperbarui.' });
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

// DELETE /api/series/:id
router.delete('/:id', verifyToken, requireRole('ADMIN'), async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM game_series WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Seri game tidak ditemukan.' });
    }

    return res.status(200).json({ message: 'Seri game berhasil dihapus.' });
  } catch (err) {
    return res.status(500).json({ message: 'Terjadi kesalahan server.', error: err.message });
  }
});

module.exports = router;
