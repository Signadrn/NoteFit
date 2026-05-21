const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

// Semua route di sini butuh auth
router.use(auth);

// GET /api/nutrition/logs?date=YYYY-MM-DD
router.get('/logs', async (req, res) => {
  const { date } = req.query;
  const userId = req.user.id;
  const targetDate = date || new Date().toISOString().split('T')[0];
  try {
    const [logs] = await pool.query(
      'SELECT * FROM nutrition_logs WHERE user_id = ? AND log_date = ?',
      [userId, targetDate]
    );
    const logIds = logs.map(l => l.id);
    let items = [];
    if (logIds.length > 0) {
      const placeholders = logIds.map(() => '?').join(',');
      [items] = await pool.query(
        `SELECT * FROM nutrition_log_items WHERE nutrition_log_id IN (${placeholders})`,
        logIds
      );
    }
    res.json({ logs, items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data nutrisi.' });
  }
});

// POST /api/nutrition/logs — buat atau update log makan
router.post('/logs', async (req, res) => {
  const userId = req.user.id;
  const { id, log_date, meal_type, total_calories, total_protein_g, total_carb_g, total_fat_g } = req.body;
  try {
    const newLog = {
      id: id || crypto.randomUUID(),
      user_id: userId,
      log_date,
      meal_type,
      total_calories: total_calories || 0,
      total_protein_g: total_protein_g || 0,
      total_carb_g: total_carb_g || 0,
      total_fat_g: total_fat_g || 0,
      created_at: Date.now(),
    };
    await pool.query(
      'INSERT INTO nutrition_logs SET ? ON DUPLICATE KEY UPDATE total_calories = VALUES(total_calories), total_protein_g = VALUES(total_protein_g)',
      [newLog]
    );
    res.status(201).json(newLog);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menyimpan log makan.' });
  }
});

// PUT /api/nutrition/logs/:id — update total kalori sebuah log
router.put('/logs/:id', async (req, res) => {
  const { id } = req.params;
  const { total_calories } = req.body;
  try {
    await pool.query(
      'UPDATE nutrition_logs SET total_calories = ? WHERE id = ? AND user_id = ?',
      [total_calories, id, req.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal update log makan.' });
  }
});

// POST /api/nutrition/log-items — tambah item makanan
router.post('/log-items', async (req, res) => {
  const { id, nutrition_log_id, food_item_id, food_name, quantity_g, calories, protein_g, carb_g, fat_g } = req.body;
  try {
    const item = {
      id: id || crypto.randomUUID(),
      nutrition_log_id,
      food_item_id: food_item_id || 'custom',
      food_name,
      quantity_g: quantity_g || 100,
      calories: calories || 0,
      protein_g: protein_g || 0,
      carb_g: carb_g || 0,
      fat_g: fat_g || 0,
    };
    await pool.query('INSERT INTO nutrition_log_items SET ?', [item]);
    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menyimpan item makanan.' });
  }
});

// PUT /api/nutrition/log-items/:id — update kalori item
router.put('/log-items/:id', async (req, res) => {
  const { id } = req.params;
  const { calories } = req.body;
  try {
    await pool.query('UPDATE nutrition_log_items SET calories = ? WHERE id = ?', [calories, id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal update item makanan.' });
  }
});

// DELETE /api/nutrition/log-items/:id
router.delete('/log-items/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM nutrition_log_items WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menghapus item makanan.' });
  }
});

module.exports = router;
