const { generateAuthenticationOptions } = require('@simplewebauthn/server');
const Voter = require('../../models/Voter');
const Credential = require('../../models/Credential');
const wa = require('../../utils/webauthn');
const T = require('../../utils/token');
const AppError = require('../../utils/AppError');

exports.loginPage = (req, res) => {
  try { T.verify(req.cookies.voter_token); return res.redirect(res.locals.base + '/dashboard'); } catch (e) { /* show login */ }
  res.render('voter/login');
};

exports.options = async (req, res) => {
  const code = String(req.body.voterCode || '').trim().toUpperCase();
  const voter = code && (await Voter.findByCode(code));
  const creds = voter ? await Credential.forVoter(voter.id) : [];
  if (!voter || voter.status !== 'active' || !creds.length) {
    throw new AppError('Voter ID not found or fingerprint not registered. Contact the election office.', 401);
  }
  const options = await generateAuthenticationOptions({
    rpID: wa.rp(req).rpID, allowCredentials: wa.allowList(creds), userVerification: wa.userVerification, timeout: 60000,
  });
  wa.setChallenge(res, 'wa_login', { ch: options.challenge, vid: voter.id });
  res.json({ ok: true, options });
};

exports.verify = async (req, res) => {
  const data = wa.readChallenge(req, 'wa_login');
  if (!data) throw new AppError('Session expired, please try again', 400);
  const voter = await Voter.find(data.vid);
  if (!voter || voter.status !== 'active') throw new AppError('Voter not active', 403);
  await wa.verifyForVoter(req.body.assertion, data.ch, voter.id, req);
  wa.clearChallenge(res, 'wa_login');
  res.cookie('voter_token', T.sign({ id: voter.id, role: 'voter' }, '2h'), T.cookie(2 * 3600 * 1000));
  res.json({ ok: true, redirect: res.locals.base + '/dashboard' });
};

exports.logout = (req, res) => {
  res.clearCookie('voter_token');
  res.redirect(res.locals.base + '/login');
};
