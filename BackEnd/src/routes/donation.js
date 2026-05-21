const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

router.use(auth);

// GET /api/donation — semua riwayat donor milik user
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM blood_donations WHERE user_id = ? ORDER BY donation_date DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil data donor darah.' });
  }
});

// POST /api/donation — tambah riwayat donor
router.post('/', async (req, res) => {
  const { donation_date, location_name, blood_type, hemoglobin_level, volume_ml, next_eligible_date, notes } = req.body;
  try {
    const newDonation = {
      id: crypto.randomUUID(),
      user_id: req.user.id,
      donation_date,
      location_name,
      blood_type,
      hemoglobin_level: hemoglobin_level || null,
      volume_ml: volume_ml || 350,
      next_eligible_date,
      notes: notes || null,
      created_at: Date.now(),
    };
    await pool.query('INSERT INTO blood_donations SET ?', [newDonation]);
    res.status(201).json(newDonation);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menyimpan data donor darah.' });
  }
});

// DELETE /api/donation/:id
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM blood_donations WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus data donor darah.' });
  }
});

module.exports = router;
