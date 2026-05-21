require('dotenv').config();
const pool = require('./src/db');

async function testDashboardQuery() {
  try {
    const today = '2026-05-18';
    
    // Test 1: Cek semua hydration_logs
    const [allHydration] = await pool.query(
      'SELECT user_id, log_date, total_ml, DATE_FORMAT(log_date, "%Y-%m-%d") as date_str FROM hydration_logs'
    );
    console.log('\n=== HYDRATION with DATE_FORMAT ===');
    allHydration.forEach(h => {
      console.log(`  user_id:${h.user_id.slice(0,8)} | log_date(raw):${h.log_date} | date_str:${h.date_str} | ml:${h.total_ml}`);
    });

    // Test 2: Query yang sama dengan yang dipakai dashboard
    console.log(`\n=== Dashboard Query (WHERE log_date = '${today}') ===`);
    for (const user of (await pool.query('SELECT id, email FROM users'))[0]) {
      const [[hydRow]] = await pool.query(
        'SELECT COALESCE(total_ml, 0) as total FROM hydration_logs WHERE user_id = ? AND log_date = ?',
        [user.id, today]
      );
      console.log(`  user:${user.email} → hydration:${hydRow ? hydRow.total : '(no row)'}`);
    }

    // Test 3: Query menggunakan DATE_FORMAT
    console.log(`\n=== Dashboard Query (WHERE DATE_FORMAT = '${today}') ===`);
    for (const user of (await pool.query('SELECT id, email FROM users'))[0]) {
      const [[hydRow]] = await pool.query(
        "SELECT COALESCE(total_ml, 0) as total FROM hydration_logs WHERE user_id = ? AND DATE_FORMAT(log_date, '%Y-%m-%d') = ?",
        [user.id, today]
      );
      console.log(`  user:${user.email} → hydration:${hydRow ? hydRow.total : '(no row)'}`);
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

testDashboardQuery();
