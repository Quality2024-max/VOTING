const db = require('../config/db');
exports.byEmail = async (email) => (await db.query('SELECT * FROM admins WHERE email=?', [email]))[0][0];
exports.find = async (id) => (await db.query('SELECT id,name,email FROM admins WHERE id=?', [id]))[0][0];
