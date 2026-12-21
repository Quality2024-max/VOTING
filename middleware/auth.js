const T = require('../utils/token');
const Admin = require('../models/Admin');
const Voter = require('../models/Voter');
const Blo = require('../models/Blo');
const isJson = (req) => (req.headers['content-type'] || '').includes('json') || (req.headers.accept || '').includes('application/json');

function deny(req, res) {
  if (isJson(req)) return res.status(401).json({ ok: false, error: 'Session expired. Please log in again.' });
  return res.redirect(res.locals.base + '/login');
}

exports.adminAuth = async (req, res, next) => {
  let admin = null;
  try {
    const p = T.verify(req.cookies.admin_token);
    if (p.role === 'admin') admin = await Admin.find(p.id);
  } catch (e) { /* invalid */ }
  if (!admin) return deny(req, res);
  req.admin = admin; res.locals.admin = admin;
  next();
};

exports.voterAuth = async (req, res, next) => {
  let voter = null;
  try {
    const p = T.verify(req.cookies.voter_token);
    if (p.role === 'voter') voter = await Voter.find(p.id);
  } catch (e) { /* invalid */ }
  if (!voter || voter.status !== 'active') return deny(req, res);
  req.voter = voter; res.locals.voter = voter;
  next();
};

exports.bloAuth = async (req, res, next) => {
  let blo = null;
  try {
    const p = T.verify(req.cookies.blo_token);
    if (p.role === 'blo') blo = await Blo.find(p.id);
  } catch (e) { /* invalid */ }
  if (!blo || blo.status !== 'active') return deny(req, res);
  req.blo = blo; res.locals.blo = blo;
  next();
};
