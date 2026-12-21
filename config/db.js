const mysql = require('mysql2/promise');
const cfg = require('./dbConfig')();

const pool = mysql.createPool({
  ...cfg,
  connectTimeout: 20000,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: ['DATE'],
});

// Server start hote hi DB check: Render logs me turant dikh jata hai ki kya problem hai
pool.check = async () => {
  const where = `${cfg.host}:${cfg.port} (db "${cfg.database}", user "${cfg.user}", ssl ${cfg.ssl ? 'ON' : 'OFF'})`;
  console.log(`🗄️  DB target: ${where}`);
  try {
    await pool.query('SELECT 1');
    const [t] = await pool.query("SELECT COUNT(*) n FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME IN ('admins','voters','blos')", [cfg.database]);
    console.log(`✅ DB connected. ${t[0].n}/3 core tables found${t[0].n < 3 ? ' — database/schema.sql chalao (ya npm run setup)' : ''}`);
  } catch (e) {
    console.error(`❌ DB connection FAILED: ${e.code || ''} ${e.message}`);
    const hints = {
      ETIMEDOUT: 'Host/port tak pahunch nahi pa raha. Check: (1) DB_HOST/DB_PORT sahi hain (Aiven dashboard se copy), (2) Aiven service "Running" hai (free plan band ho jata hai), (3) Aiven "Allowed IP addresses" me 0.0.0.0/0 hai.',
      ECONNREFUSED: 'Us host:port par koi database sun nahi raha. DB_PORT galat ho sakta hai.',
      ENOTFOUND: 'DB_HOST galat hai (sirf host likho, jaise xxxx.aivencloud.com; mysql:// ya :port mat lagao).',
      ER_ACCESS_DENIED_ERROR: 'User ya password galat hai.',
      ER_BAD_DB_ERROR: 'DB_NAME wala database exist nahi karta (Aiven me aksar defaultdb).',
      HANDSHAKE_SSL_ERROR: 'SSL ka issue. DB_SSL=true rakho.',
    };
    if (hints[e.code]) console.error('👉 ' + hints[e.code]);
  }
};

module.exports = pool;
