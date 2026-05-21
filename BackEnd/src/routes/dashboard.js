const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

router.use(auth);

// GET /api/dashboard?date=YYYY-MM-DD — summary semua data untuk hari ini
router.get('/', async (req, res) => {
  const { date } = req.query;
  const today = date || new Date().toISOString().split('T')[0];
  const userId = req.user.id;

  try {
    const [[user]] = await pool.query(
      'SELECT id, name, email, gender, weight_kg, height_cm, calorie_target, water_target_ml FROM users WHERE id = ?',
      [userId]
    );
    const [[caloriesRow]] = await pool.query(
      'SELECT COALESCE(SUM(total_calories), 0) as total FROM nutrition_logs WHERE user_id = ? AND log_date = ?',
      [userId, today]
    );
    const [[hydrationRow]] = await pool.query(
      'SELECT COALESCE(total_ml, 0) as total FROM hydration_logs WHERE user_id = ? AND log_date = ?',
      [userId, today]
    );
    const [[burnedRow]] = await pool.query(
      'SELECT COALESCE(SUM(calories_burned), 0) as total FROM exercises WHERE user_id = ? AND log_date = ?',
      [userId, today]
    );
    const [[lastDonation]] = await pool.query(
      'SELECT donation_date, next_eligible_date, location_name FROM blood_donations WHERE user_id = ? ORDER BY donation_date DESC LIMIT 1',
      [userId]
    );

    const response = {
      user,
      today,
      calories_consumed: Number(caloriesRow.total),
      water_consumed_ml: hydrationRow ? Number(hydrationRow.total) : 0,
      calories_burned: Number(burnedRow.total),
      last_donation: lastDonation || null,
    };

    console.log(`📊 Dashboard [user:${userId.slice(0,8)}] date:${today} → cal:${response.calories_consumed} water:${response.water_consumed_ml}ml burned:${response.calories_burned}`);
    res.json(response);
  } catch (err) {
    console.error('❌ Dashboard error:', err.message);
    res.status(500).json({ error: 'Gagal mengambil data dashboard.' });
  }
});

// GET /api/dashboard/weekly?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/weekly', async (req, res) => {
  const { from, to } = req.query;
  const userId = req.user.id;

  if (!from || !to) {
    return res.status(400).json({ error: 'Parameter from dan to wajib diisi.' });
  }

  try {
    const [nutritionLogs] = await pool.query(
      "SELECT DATE_FORMAT(log_date, '%Y-%m-%d') as log_date, SUM(total_calories) as total_calories FROM nutrition_logs WHERE user_id = ? AND log_date BETWEEN ? AND ? GROUP BY log_date",
      [userId, from, to]
    );
    const [hydrationLogs] = await pool.query(
      "SELECT DATE_FORMAT(log_date, '%Y-%m-%d') as log_date, total_ml FROM hydration_logs WHERE user_id = ? AND log_date BETWEEN ? AND ?",
      [userId, from, to]
    );
    const [exerciseLogs] = await pool.query(
      "SELECT DATE_FORMAT(log_date, '%Y-%m-%d') as log_date, SUM(calories_burned) as total_calories_burned FROM exercises WHERE user_id = ? AND log_date BETWEEN ? AND ? GROUP BY log_date",
      [userId, from, to]
    );

    res.json({ nutritionLogs, hydrationLogs, exerciseLogs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengambil data mingguan.' });
  }
});

module.exports = router;
