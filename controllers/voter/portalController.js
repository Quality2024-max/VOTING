const { generateAuthenticationOptions } = require('@simplewebauthn/server');
const Election = require('../../models/Election');
const Candidate = require('../../models/Candidate');
const Ballot = require('../../models/Ballot');
const Credential = require('../../models/Credential');
const wa = require('../../utils/webauthn');
const AppError = require('../../utils/AppError');
const { electionStatus } = require('../../utils/format');
const { build } = require('../../utils/results');

const { ensureVotable, castBallot } = require('../../utils/votable');
const PR = require('../../utils/phoneRequests');
const phoneQr = require('./phoneAuthController');

exports.dashboard = async (req, res) => {
  const items = (await Election.forVoter(req.voter.id)).map((e) => ({ ...e, status: electionStatus(e), voted: !!e.voted }));
  res.render('voter/dashboard', {
    live: items.filter((e) => e.status === 'live'),
    upcoming: items.filter((e) => e.status === 'upcoming'),
    ended: items.filter((e) => e.status === 'ended'),
  });
};

exports.ballot = async (req, res) => {
  try {
    const e = await ensureVotable(req.voter, req.params.id);
    res.render('voter/vote', { election: e, candidates: await Candidate.byElection(e.id) });
  } catch (err) {
    if (!err.expose) throw err;
    res.flash('warning', err.message);
    res.redirect(res.locals.base + '/dashboard');
  }
};

exports.voteOptions = async (req, res) => {
  const e = await ensureVotable(req.voter, req.params.id);
  const creds = await Credential.forVoter(req.voter.id);
  const options = await generateAuthenticationOptions({
    rpID: wa.rp(req).rpID, allowCredentials: wa.allowList(creds), userVerification: wa.userVerification, timeout: 60000,
  });
  wa.setChallenge(res, 'wa_vote', { ch: options.challenge, vid: req.voter.id, eid: e.id });
  res.json({ ok: true, options });
};

exports.castVote = async (req, res) => {
  const e = await ensureVotable(req.voter, req.params.id);
  const data = wa.readChallenge(req, 'wa_vote');
  if (!data || data.vid !== req.voter.id || data.eid !== e.id) throw new AppError('Fingerprint session expired, try again', 400);

  const cand = await Candidate.find(Number(req.body.candidateId));
  if (!cand || cand.election_id !== e.id) throw new AppError('Invalid candidate', 400);

  await wa.verifyForVoter(req.body.assertion, data.ch, req.voter.id, req);
  wa.clearChallenge(res, 'wa_vote');
  await castBallot(e.id, req.voter.id, cand.id);
  res.json({ ok: true, redirect: `${res.locals.base}/elections/${e.id}/voted` });
};

exports.voted = async (req, res) => {
  const e = await Election.find(req.params.id);
  if (!e || !(await Election.hasVoted(e.id, req.voter.id))) return res.redirect(res.locals.base + '/dashboard');
  res.render('voter/voted', { election: e });
};

exports.results = async (req, res) => {
  const e = await Election.find(req.params.id);
  if (!e || !(await Election.eligible(e.id, req.voter.id))) throw new AppError('Election not found', 404);
  if (!e.results_published) {
    res.flash('info', 'Result has not been declared yet.');
    return res.redirect(res.locals.base + '/dashboard');
  }
  const [rows, eligible] = await Promise.all([Ballot.tally(e.id), Election.eligibleCount(e.id)]);
  res.render('voter/results', { e, r: build(rows, eligible) });
};

// ---- Computer par vote: phone ke fingerprint se confirm (QR) ----
exports.voteQrStart = async (req, res) => {
  const e = await ensureVotable(req.voter, req.params.id);
  const cand = await Candidate.find(Number(req.body.candidateId));
  if (!cand || cand.election_id !== e.id) throw new AppError('Invalid candidate', 400);
  const r = PR.create({ type: 'vote', voterId: req.voter.id, eid: e.id, candidateId: cand.id });
  res.json(await phoneQr.qrResponse(req, res, r));
};

exports.voteQrPoll = async (req, res) => {
  const r = PR.get(req.body.id);
  if (!r || r.type !== 'vote' || r.voterId !== req.voter.id || String(r.eid) !== String(req.params.id) || !PR.secretOk(r, req.body.secret)) {
    throw new AppError('This QR has expired. Please try again.', 410);
  }
  if (r.status !== 'approved') return res.json({ ok: true, status: 'pending' });
  PR.remove(r.id);
  res.json({ ok: true, status: 'approved', redirect: `${res.locals.base}/elections/${r.eid}/voted` });
};
