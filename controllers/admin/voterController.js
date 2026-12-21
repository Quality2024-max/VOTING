const Voter = require('../../models/Voter');
const Credential = require('../../models/Credential');
const AppError = require('../../utils/AppError');
const parseVoter = require('../../utils/voterInput');
const Photo = require('../../utils/photo');

const loadVoter = async (req) => {
  const v = await Voter.find(req.params.id);
  if (!v) throw new AppError('Voter not found', 404);
  return v;
};
const enroll = require('../shared/enroll')(loadVoter);
const phone = require('../shared/phoneLink')(loadVoter);

exports.list = async (req, res) => {
  const q = String(req.query.q || '').trim();
  res.render('admin/voters', { voters: await Voter.list(q), q });
};

exports.newForm = (req, res) => res.render('admin/voter-form');

// Step 1 (multipart + JSON jawab): voter details + photo save (status = pending)
exports.apiCreate = async (req, res) => {
  const photo = req.file ? req.file.filename : null;
  try {
    const d = parseVoter(req.body);
    const v = await Voter.create({ ...d, photo, bloId: null });
    res.json({ ok: true, id: v.id, code: v.code });
  } catch (e) {
    Photo.remove(photo); // voter save nahi hua to photo bhi hata do
    if (e.code === 'ER_DUP_ENTRY') throw new AppError('This mobile number is already registered', 409);
    throw e;
  }
};

exports.show = async (req, res) => {
  const voter = await Voter.findWithBlo(req.params.id);
  if (!voter) throw new AppError('Voter not found', 404);
  res.render('admin/voter-show', { v: voter, creds: await Credential.forVoter(voter.id) });
};

// Step 2 + 3: fingerprint registration (shared with BLO portal)
exports.regOptions = enroll.regOptions;
exports.regVerify = enroll.regVerify;
exports.phoneLink = phone.link;
exports.status = phone.status;

// Voter ki photo (sirf logged-in admin ko)
exports.photo = async (req, res) => Photo.send(res, await loadVoter(req));

exports.setStatus = async (req, res) => {
  const v = await Voter.find(req.params.id);
  if (!v) throw new AppError('Voter not found', 404);
  const status = req.body.status;
  if (!['active', 'blocked'].includes(status)) throw new AppError('Invalid status');
  if (status === 'active' && !(await Credential.forVoter(v.id)).length) {
    res.flash('warning', 'Register a fingerprint first, then activate this voter.');
  } else {
    await Voter.setStatus(v.id, status);
    res.flash('success', `Voter ${status === 'blocked' ? 'blocked' : 'activated'}.`);
  }
  res.redirect(`${res.locals.base}/voters/${v.id}`);
};

exports.removeDevice = async (req, res) => {
  await Credential.remove(req.params.cid, req.params.id);
  const left = await Credential.forVoter(req.params.id);
  if (!left.length) await Voter.setStatus(req.params.id, 'pending');
  res.flash('success', 'Device removed.');
  res.redirect(`${res.locals.base}/voters/${req.params.id}`);
};

exports.remove = async (req, res) => {
  if (await Voter.hasVotedAnywhere(req.params.id)) {
    res.flash('danger', 'This voter has already voted, so they cannot be deleted. Block them instead.');
    return res.redirect(`${res.locals.base}/voters/${req.params.id}`);
  }
  const gone = await Voter.find(req.params.id);
  await Voter.remove(req.params.id);
  if (gone) Photo.remove(gone.photo);
  res.flash('success', 'Voter deleted.');
  res.redirect(res.locals.base + '/voters');
};
