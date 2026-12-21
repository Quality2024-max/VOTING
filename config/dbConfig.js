const fs = require('fs');

// Ek jagah se DB settings: ya to DATABASE_URL (Aiven ka "Service URI") ya alag DB_* variables
module.exports = () => {
  const e = process.env;
  const c = {
    host: (e.DB_HOST || 'localhost').trim().replace(/^mysql:\/\//i, '').replace(/\/.*$/, ''),
    port: Number(e.DB_PORT) || 3306,
    user: (e.DB_USER || 'root').trim(),
    password: e.DB_PASSWORD || '',
    database: (e.DB_NAME || 'online_voting').trim(),
    ssl: e.DB_SSL === 'true',
  };
  // galti se DB_HOST me "host:port" paste ho gaya ho
  const m = c.host.match(/^(.*):(\d+)$/);
  if (m) { c.host = m[1]; if (!e.DB_PORT) c.port = Number(m[2]); }

  if (e.DATABASE_URL) {
    const u = new URL(e.DATABASE_URL.trim());
    c.host = u.hostname;
    c.port = Number(u.port) || 3306;
    c.user = decodeURIComponent(u.username);
    c.password = decodeURIComponent(u.password);
    c.database = decodeURIComponent(u.pathname.replace(/^\//, '')) || c.database;
    const mode = (u.searchParams.get('ssl-mode') || '').toUpperCase();
    if (mode && mode !== 'DISABLED') c.ssl = true;
  }

  let ssl;
  if (c.ssl) {
    const ca = e.DB_SSL_CA;
    ssl = ca
      ? { ca: fs.existsSync(ca) ? fs.readFileSync(ca, 'utf8') : ca.replace(/\\n/g, '\n'), rejectUnauthorized: true }
      : { rejectUnauthorized: false };
  }
  return { host: c.host, port: c.port, user: c.user, password: c.password, database: c.database, ssl };
};
