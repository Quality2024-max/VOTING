require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

(async () => {
  const { database: dbName, ...cfg } = require('../config/dbConfig')();
  const conn = await mysql.createConnection({ ...cfg, connectTimeout: 20000, multipleStatements: true });
  console.log(`🗄️  Connected to ${cfg.host}:${cfg.port}`);
  // cloud DB me CREATE DATABASE ki permission na ho to bhi chalne do (database pehle se bana hota hai)
  try { await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`); } catch (e) { /* ignore */ }
  await conn.query(`USE \`${dbName}\``);
  await conn.query(fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8'));
  console.log('✅ Tables ready');

  // Purane database ke liye: voters table me photo + blo_id columns (ek hi baar lagta hai, dobara chalane par safe)
  const [cols] = await conn.query(
    "SELECT COLUMN_NAME AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME='voters'", [dbName]);
  const have = new Set(cols.map((r) => r.c));
  if (!have.has('photo')) {
    await conn.query('ALTER TABLE voters ADD COLUMN photo VARCHAR(255) NULL AFTER address');
    console.log('✅ voters.photo column added');
  }
  if (!have.has('blo_id')) {
    await conn.query('ALTER TABLE voters ADD COLUMN blo_id INT NULL AFTER photo, ADD KEY idx_voters_blo (blo_id), ' +
      'ADD CONSTRAINT fk_voter_blo FOREIGN KEY (blo_id) REFERENCES blos(id) ON DELETE SET NULL');
    console.log('✅ voters.blo_id column added');
  }

  const [rows] = await conn.query('SELECT COUNT(*) AS n FROM admins');
  if (!rows[0].n) {
    const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
    const pass = process.env.ADMIN_PASSWORD || 'Admin@12345';
    const hash = await bcrypt.hash(pass, 12);
    await conn.query('INSERT INTO admins(name,email,password_hash) VALUES(?,?,?)', [process.env.ADMIN_NAME || 'Super Admin', email, hash]);
    console.log(`✅ Admin created: ${email}`);
  } else {
    console.log('ℹ️  Admin already exists, skip');
  }
  await conn.end();
})().catch((e) => { console.error('❌', e.message); process.exit(1); });
