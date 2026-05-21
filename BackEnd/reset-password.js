require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./src/db');

async function resetPassword() {
  const email = 'signa@gmail.com'; // Ganti jika perlu
  const newPassword = 'password123';

  try {
    const [users] = await pool.query('SELECT id, email FROM users');
    console.log('\nAkun yang ada di database:');
    users.forEach(u => console.log(`  - ${u.email}`));

    const hash = await bcrypt.hash(newPassword, 10);
    const [result] = await pool.query(
      'UPDATE users SET password_hash = ? WHERE email = ?',
      [hash, email]
    );

    if (result.affectedRows > 0) {
      console.log(`\n✅ Password untuk ${email} berhasil direset ke: "${newPassword}"`);
    } else {
      console.log(`\n❌ Email ${email} tidak ditemukan. Ganti variabel 'email' di script ini.`);
    }
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

resetPassword();
