const Voter = require('../../models/Voter');
const T = require('../../utils/token');
const AppError = require('../../utils/AppError');

// Token hi authentication hai (BLO/admin ne 20 minute ke liye banaya QR link)
const loadByToken = async (req) => {
  let p;
  try { p = T.verify(req.params.token); } catch (e) { throw new AppError('This link has expired. Ask your BLO for a new QR code.', 400); }
  if (p.r !== 'e') throw new AppError('Invalid link', 400);
  const v = await Voter.find(p.v);
  if (!v) throw new AppError('Voter not found', 404);
  if (v.status === 'blocked') throw new AppError('This voter is blocked. Contact your BLO.', 403);
  return v;
};
const enroll = require('../shared/enroll')(loadByToken);

exports.page = async (req, res) => {
  try {
    const v = await loadByToken(req);
    res.render('voter/enroll', { v: { name: v.name, voter_code: v.voter_code }, token: req.params.token, reason: null });
  } catch (e) {
    if (!e.expose) throw e;
    res.status(e.status || 400).render('voter/enroll', { v: null, token: '', reason: e.message });
  }
};
exports.regOptions = enroll.regOptions;
exports.regVerify = enroll.regVerify;
