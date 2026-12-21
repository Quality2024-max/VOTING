const bcrypt = require('bcryptjs');
const Admin = require('../../models/Admin');
const T = require('../../utils/token');

exports.loginPage = (req, res) => {
  try { T.verify(req.cookies.admin_token); return res.redirect(res.locals.base + '/'); } catch (e) { /* show login */ }
  res.render('admin/login');
};

exports.login = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const admin = await Admin.byEmail(email);
  const ok = admin && (await bcrypt.compare(String(req.body.password || ''), admin.password_hash));
  if (!ok) {
    res.flash('danger', 'Invalid email or password');
    return res.redirect(res.locals.base + '/login');
  }
  res.cookie('admin_token', T.sign({ id: admin.id, role: 'admin' }, '8h'), T.cookie(8 * 3600 * 1000));
  res.redirect(res.locals.base + '/');
};

exports.logout = (req, res) => {
  res.clearCookie('admin_token');
  res.redirect(res.locals.base + '/login');
};
