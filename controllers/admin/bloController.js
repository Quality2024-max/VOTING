const bcrypt = require('bcryptjs');
const Blo = require('../../models/Blo');
const AppError = require('../../utils/AppError');

const parse = (b) => {
  const d = {
    name: String(b.name || '').trim(),
    email: String(b.email || '').trim().toLowerCase(),
    mobile: String(b.mobile || '').trim(),
    area: String(b.area || '').trim(),
  };
  if (d.name.length < 2) throw new AppError('BLO name is required');
  if (!/^\S+@\S+\.\S+$/.test(d.email)) throw new AppError('Enter a valid email address');
  if (!/^[6-9]\d{9}$/.test(d.mobile)) throw new AppError('Enter a valid 10-digit mobile number');
  if (d.area.length > 150) throw new AppError('Area / block name is too long');
  return d;
};
const checkPassword = (p) => {
  p = String(p || '');
  if (p.length < 8) throw new AppError('Password must be at least 8 characters');
  return p;
};
const load = async (id) => {
  const b = await Blo.find(id);
  if (!b) throw new AppError('BLO not found', 404);
  return b;
};
const dupMessage = (e) => (/uq_blo_email/.test(e.message) ? 'This email is already used by another BLO' : 'This mobile number is already used by another BLO');

exports.list = async (req, res) => res.render('admin/blos', { items: await Blo.list() });

exports.newForm = (req, res) => res.render('admin/blo-form', { b: null, form: {} });

exports.create = async (req, res) => {
  let d;
  try {
    d = parse(req.body);
    const password = checkPassword(req.body.password);
    const r = await Blo.create({ ...d, passwordHash: await bcrypt.hash(password, 12) });
    res.flash('success', `BLO created. BLO ID: ${r.code} — share this ID and the password you set with the officer.`);
    return res.redirect(res.locals.base + '/blos');
  } catch (e) {
    const msg = e.code === 'ER_DUP_ENTRY' ? dupMessage(e) : (e.expose ? e.message : null);
    if (!msg) throw e;
    res.locals.flash = { type: 'danger', msg };
    return res.render('admin/blo-form', { b: null, form: req.body });
  }
};

exports.editForm = async (req, res) => res.render('admin/blo-form', { b: await load(req.params.id), form: {} });

exports.update = async (req, res) => {
  const b = await load(req.params.id);
  try {
    await Blo.update(b.id, parse(req.body));
    res.flash('success', 'BLO details updated.');
    return res.redirect(res.locals.base + '/blos');
  } catch (e) {
    const msg = e.code === 'ER_DUP_ENTRY' ? dupMessage(e) : (e.expose ? e.message : null);
    if (!msg) throw e;
    res.locals.flash = { type: 'danger', msg };
    return res.render('admin/blo-form', { b, form: req.body });
  }
};

exports.resetPassword = async (req, res) => {
  const b = await load(req.params.id);
  try {
    await Blo.setPassword(b.id, await bcrypt.hash(checkPassword(req.body.password), 12));
    res.flash('success', `Password changed for ${b.name}.`);
  } catch (e) {
    if (!e.expose) throw e;
    res.flash('danger', e.message);
  }
  res.redirect(`${res.locals.base}/blos/${b.id}/edit`);
};

exports.setStatus = async (req, res) => {
  const b = await load(req.params.id);
  const status = req.body.status;
  if (!['active', 'disabled'].includes(status)) throw new AppError('Invalid status');
  await Blo.setStatus(b.id, status);
  res.flash('success', `${b.name} ${status === 'active' ? 'enabled' : 'disabled (cannot log in)'}.`);
  res.redirect(res.locals.base + '/blos');
};

exports.remove = async (req, res) => {
  const b = await load(req.params.id);
  await Blo.remove(b.id);
  res.flash('success', `${b.name} deleted. Voters added by this BLO are kept.`);
  res.redirect(res.locals.base + '/blos');
};
