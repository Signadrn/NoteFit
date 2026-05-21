const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

router.use(auth);

// GET /api/exercise?date=YYYY-MM-DD
router.get('/', async (req, res) => {
  const { date } = req.query;
  const targetDate = date || new Date().toISOString().split('T')[0];
  try {
    const [rows] = await pool.query(
      'SELECT * FROM exercises WHERE user_id = ? AND log_date = ? ORDER BY created_at DESC',
      [req.user.id, targetDate]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil data olahraga.' });
  }
});

// POST /api/exercise — tambah log olahraga
router.post('/', async (req, res) => {
  const { log_date, activity_name, met_value, duration_min, calories_burned, notes } = req.body;
  try {
    const newExercise = {
      id: crypto.randomUUID(),
      user_id: req.user.id,
      log_date: log_date || new Date().toISOString().split('T')[0],
      activity_name,
      met_value: met_value || 1.0,
      duration_min: duration_min || 0,
      calories_burned: calories_burned || 0,
      notes: notes || null,
      created_at: Date.now(),
    };
    await pool.query('INSERT INTO exercises SET ?', [newExercise]);
    res.status(201).json(newExercise);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menyimpan olahraga.' });
  }
});

// DELETE /api/exercise/:id
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM exercises WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus olahraga.' });
  }
});

module.exports = router;
