const QR = require('qrcode');
const { generateAuthenticationOptions } = require('@simplewebauthn/server');
const Voter = require('../../models/Voter');
const Credential = require('../../models/Credential');
const Election = require('../../models/Election');
const Candidate = require('../../models/Candidate');
const wa = require('../../utils/webauthn');
const T = require('../../utils/token');
const PR = require('../../utils/phoneRequests');
const AppError = require('../../utils/AppError');
const { ensureVotable, castBallot } = require('../../utils/votable');

const origin = (req) => (process.env.VOTER_PUBLIC_URL ? process.env.VOTER_PUBLIC_URL.replace(/\/+$/, '') : `${req.protocol}://${req.get('host')}`);

// QR ka response (computer ko): id/secret/code + QR image
async function qrResponse(req, res, r) {
  const url = `${origin(req)}${res.locals.base}/approve/${r.id}`;
  const qr = await QR.toDataURL(url, { margin: 1, width: 300, errorCorrectionLevel: 'M' });
  return { ok: true, id: r.id, secret: r.secret, code: r.code, url, qr, ttl: PR.TTL_SECONDS };
}
exports.qrResponse = qrResponse;

// ---------- Computer: login via phone ----------
exports.loginStart = async (req, res) => {
  const code = String(req.body.voterCode || '').trim().toUpperCase();
  const voter = code && (await Voter.findByCode(code));
  const creds = voter ? await Credential.forVoter(voter.id) : [];
  if (!voter || voter.status !== 'active' || !creds.length) {
    throw new AppError('Voter ID not found or fingerprint not registered. Contact the election office.', 401);
  }
  res.json(await qrResponse(req, res, PR.create({ type: 'login', voterId: voter.id })));
};

exports.loginPoll = async (req, res) => {
  const r = PR.get(req.body.id);
  if (!r || r.type !== 'login' || !PR.secretOk(r, req.body.secret)) throw new AppError('This QR has expired. Please try again.', 410);
  if (r.status !== 'approved') return res.json({ ok: true, status: 'pending' });
  PR.remove(r.id); // ek hi baar kaam aata hai
  const voter = await Voter.find(r.voterId);
  if (!voter || voter.status !== 'active') throw new AppError('Voter not active', 403);
  res.cookie('voter_token', T.sign({ id: voter.id, role: 'voter' }, '2h'), T.cookie(2 * 3600 * 1000));
  res.json({ ok: true, status: 'approved', redirect: res.locals.base + '/dashboard' });
};

// ---------- Phone: approve page ----------
const load = (req) => {
  const r = PR.get(req.params.id);
  if (!r) throw new AppError('This request has expired. Start again on your computer.', 410);
  if (r.status === 'approved') throw new AppError('This request was already used.', 410);
  return r;
};

exports.page = async (req, res) => {
  let r;
  try { r = load(req); } catch (e) {
    return res.status(410).render('voter/approve', { r: null, reason: e.message, voter: null, election: null, cand: null, id: '' });
  }
  const voter = await Voter.find(r.voterId);
  let election = null, cand = null;
  if (r.type === 'vote') { election = await Election.find(r.eid); cand = await Candidate.find(r.candidateId); }
  res.render('voter/approve', { r, reason: null, voter: { name: voter.name, voter_code: voter.voter_code }, election, cand, id: r.id });
};

// Step 1: computer par dikha code type karo, phir fingerprint options milte hain
exports.options = async (req, res) => {
  const r = load(req);
  if (String(req.body.code || '').trim() !== r.code) {
    r.tries += 1;
    if (r.tries >= 5) { PR.remove(r.id); throw new AppError('Too many wrong codes. Start again on your computer.', 403); }
    throw new AppError(`Wrong code. Type the 4-digit code shown on your computer (${5 - r.tries} tries left).`, 403);
  }
  const creds = await Credential.forVoter(r.voterId);
  if (!creds.length) throw new AppError('No fingerprint registered for this voter', 400);
  const options = await generateAuthenticationOptions({
    rpID: wa.rp(req).rpID, allowCredentials: wa.allowList(creds), userVerification: wa.userVerification, timeout: 60000,
  });
  r.codeOk = true;
  r.challenge = options.challenge;
  res.json({ ok: true, options });
};

// Step 2: fingerprint verify. Login = approve; Vote = vote yahin cast hota hai
exports.verify = async (req, res) => {
  const r = load(req);
  if (!r.codeOk || !r.challenge) throw new AppError('Please enter the code first', 400);
  const challenge = r.challenge;
  r.challenge = null; // ek challenge ek hi baar
  await wa.verifyForVoter(req.body.assertion, challenge, r.voterId, req);

  if (r.type === 'vote') {
    const voter = await Voter.find(r.voterId);
    if (!voter || voter.status !== 'active') throw new AppError('Voter not active', 403);
    const e = await ensureVotable(voter, r.eid);
    await castBallot(e.id, voter.id, r.candidateId);
  }
  r.status = 'approved';
  r.expires = Date.now() + 60 * 1000; // computer ko poll karne ka time
  res.json({ ok: true, type: r.type });
};
