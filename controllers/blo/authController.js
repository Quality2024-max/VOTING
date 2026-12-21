const bcrypt = require('bcryptjs');
const Blo = require('../../models/Blo');
const T = require('../../utils/token');

// user na milne par bhi bcrypt chalta hai, taaki response time se pata na chale ki BLO ID sahi hai ya nahi
const DUMMY = bcrypt.hashSync('not-a-real-password', 12);

exports.loginPage = (req, res) => {
  try { T.verify(req.cookies.blo_token); return res.redirect(res.locals.base + '/'); } catch (e) { /* show login */ }
  res.render('blo/login');
};

exports.login = async (req, res) => {
  const login = String(req.body.login || '').trim();
  const blo = login ? await Blo.byLogin(login) : null;
  const ok = await bcrypt.compare(String(req.body.password || ''), blo ? blo.password_hash : DUMMY);
  if (!blo || !ok) {
    res.flash('danger', 'Invalid BLO ID / email or password');
    return res.redirect(res.locals.base + '/login');
  }
  if (blo.status !== 'active') {
    res.flash('danger', 'This BLO account is disabled. Contact the administrator.');
    return res.redirect(res.locals.base + '/login');
  }
  res.cookie('blo_token', T.sign({ id: blo.id, role: 'blo' }, '8h'), T.cookie(8 * 3600 * 1000));
  res.redirect(res.locals.base + '/');
};

exports.logout = (req, res) => {
  res.clearCookie('blo_token');
  res.redirect(res.locals.base + '/login');
};
