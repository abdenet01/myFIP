require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const db = require('../db');

async function setup() {
  await db.initialize();
  const email = (process.env.ADMIN_EMAIL || 'admin@campushub.local').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin123!';
  const name = process.env.ADMIN_NAME || 'CampusHub Administrator';
  const hash = await bcrypt.hash(password, 12);

  await db.query(
    `INSERT INTO users (full_name, email, password_hash, role, status)
     VALUES (?, ?, ?, 'admin', 'active')
     ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash),
       role = 'admin', status = 'active'`,
    [name, email, hash]
  );

  await db.query(
    `INSERT IGNORE INTO categories (name, status) VALUES
     ('Internships', 'active'), ('Scholarships', 'active'), ('Research', 'active'),
     ('Events', 'active'), ('Volunteer', 'active'), ('Workshops', 'active')`
  );

  console.log(`CampusHub database ready.`);
  console.log(`Admin login: ${email} / ${password}`);
  process.exit(0);
}

setup().catch((error) => {
  console.error('Database setup failed:', error.message);
  process.exit(1);
});
