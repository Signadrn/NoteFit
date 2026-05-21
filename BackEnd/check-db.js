require('dotenv').config();
const pool = require('./src/db');

async function checkDB() {
  try {
    // Cek users
    const [users] = await pool.query('SELECT id, name, email, created_at FROM users');
    console.log('\n=== USERS ===');
    users.forEach(u => console.log(`  ID: ${u.id.slice(0,8)}... | ${u.email} | ${u.name}`));

    // Cek hydration logs
    const [hydration] = await pool.query('SELECT user_id, log_date, total_ml FROM hydration_logs ORDER BY log_date DESC LIMIT 10');
    console.log('\n=== HYDRATION LOGS ===');
    if (hydration.length === 0) {
      console.log('  (tidak ada data)');
    } else {
      hydration.forEach(h => console.log(`  user:${h.user_id.slice(0,8)}... | date:${h.log_date} | total:${h.total_ml}ml`));
    }

    // Cek nutrition logs
    const [nutrition] = await pool.query('SELECT user_id, log_date, meal_type, total_calories FROM nutrition_logs ORDER BY log_date DESC LIMIT 5');
    console.log('\n=== NUTRITION LOGS ===');
    if (nutrition.length === 0) {
      console.log('  (tidak ada data)');
    } else {
      nutrition.forEach(n => console.log(`  user:${n.user_id.slice(0,8)}... | date:${n.log_date} | ${n.meal_type} | ${n.total_calories} kcal`));
    }

    // Cek exercises
    const [exercises] = await pool.query('SELECT user_id, log_date, activity_name, calories_burned FROM exercises ORDER BY log_date DESC LIMIT 5');
    console.log('\n=== EXERCISES ===');
    if (exercises.length === 0) {
      console.log('  (tidak ada data)');
    } else {
      exercises.forEach(e => console.log(`  user:${e.user_id.slice(0,8)}... | date:${e.log_date} | ${e.activity_name} | ${e.calories_burned} kcal`));
    }

    console.log('\n✅ Database check selesai');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

checkDB();
