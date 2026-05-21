const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

router.use(auth);

// GET /api/hydration?date=YYYY-MM-DD
router.get('/', async (req, res) => {
  const { date } = req.query;
  const targetDate = date || new Date().toISOString().split('T')[0];
  try {
    const [rows] = await pool.query(
      'SELECT * FROM hydration_logs WHERE user_id = ? AND log_date = ?',
      [req.user.id, targetDate]
    );
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil data hidrasi.' });
  }
});

// POST /api/hydration — tambah ml minum (upsert)
router.post('/', async (req, res) => {
  const { date, ml } = req.body;
  const userId = req.user.id;
  const targetDate = date || new Date().toISOString().split('T')[0];

  try {
    const [rows] = await pool.query(
      'SELECT * FROM hydration_logs WHERE user_id = ? AND log_date = ?',
      [userId, targetDate]
    );

    const newEntry = { time: new Date().toISOString(), ml };

    if (rows.length === 0) {
      const newLog = {
        id: crypto.randomUUID(),
        user_id: userId,
        log_date: targetDate,
        total_ml: ml,
        entries: JSON.stringify([newEntry]),
        created_at: Date.now(),
      };
      await pool.query('INSERT INTO hydration_logs SET ?', [newLog]);
      res.status(201).json({ ...newLog, entries: [newEntry] });
    } else {
      const log = rows[0];
      const entries = typeof log.entries === 'string' ? JSON.parse(log.entries) : (log.entries || []);
      entries.push(newEntry);
      const newTotal = log.total_ml + ml;
      await pool.query(
        'UPDATE hydration_logs SET total_ml = ?, entries = ? WHERE id = ?',
        [newTotal, JSON.stringify(entries), log.id]
      );
      res.json({ ...log, total_ml: newTotal, entries });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menyimpan data hidrasi.' });
  }
});

// PUT /api/hydration/:id — update total_ml dan entries langsung
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { total_ml, entries } = req.body;
  try {
    await pool.query(
      'UPDATE hydration_logs SET total_ml = ?, entries = ? WHERE id = ? AND user_id = ?',
      [total_ml, JSON.stringify(entries), id, req.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal update data hidrasi.' });
  }
});

// DELETE /api/hydration/:id — reset log hidrasi hari ini
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM hydration_logs WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus data hidrasi.' });
  }
});

module.exports = router;
