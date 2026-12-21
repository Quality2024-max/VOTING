const db = require('../config/db');
const crypto = require('crypto');
const q = async (sql, p) => (await db.query(sql, p))[0];

const PUBLIC = 'id,blo_code,name,email,mobile,area,status,created_at';

// BLO ID (login ke liye) automatic: BLO + 6 digit
exports.create = async ({ name, email, mobile, area, passwordHash }) => {
  for (let i = 0; i < 5; i++) {
    const code = 'BLO' + crypto.randomInt(100000, 999999);
    try {
      const [r] = await db.query(
        'INSERT INTO blos(blo_code,name,email,mobile,area,password_hash) VALUES(?,?,?,?,?,?)',
        [code, name, email, mobile, area || null, passwordHash]);
      return { id: r.insertId, code };
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY' && /uq_blo_code/.test(e.message)) continue;
      throw e;
    }
  }
  throw new Error('Could not generate a unique BLO id');
};

// login: BLO ID (BLO123456) ya email dono chalte hain
exports.byLogin = async (login) => (await q('SELECT * FROM blos WHERE blo_code=? OR email=?', [login.toUpperCase(), login.toLowerCase()]))[0];
exports.find = async (id) => (await q(`SELECT ${PUBLIC} FROM blos WHERE id=?`, [id]))[0];
exports.list = () => q(
  `SELECT b.id,b.blo_code,b.name,b.email,b.mobile,b.area,b.status,b.created_at,
          (SELECT COUNT(*) FROM voters v WHERE v.blo_id=b.id) AS voters
     FROM blos b ORDER BY b.id DESC`);
exports.update = (id, { name, email, mobile, area }) =>
  db.query('UPDATE blos SET name=?,email=?,mobile=?,area=? WHERE id=?', [name, email, mobile, area || null, id]);
exports.setPassword = (id, passwordHash) => db.query('UPDATE blos SET password_hash=? WHERE id=?', [passwordHash, id]);
exports.setStatus = (id, status) => db.query('UPDATE blos SET status=? WHERE id=?', [status, id]);
exports.remove = (id) => db.query('DELETE FROM blos WHERE id=?', [id]); // voters.blo_id -> NULL (voters delete nahi hote)
exports.count = async () => (await q('SELECT COUNT(*) n FROM blos'))[0].n;
