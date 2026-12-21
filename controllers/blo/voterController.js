const Voter = require('../../models/Voter');
const Credential = require('../../models/Credential');
const AppError = require('../../utils/AppError');
const parseVoter = require('../../utils/voterInput');
const Photo = require('../../utils/photo');

// BLO sirf apne add kiye hue voters dekh/edit kar sakta hai
const own = async (req) => {
  const v = await Voter.find(req.params.id);
  if (!v || v.blo_id !== req.blo.id) throw new AppError('Voter not found', 404);
  return v;
};
const enroll = require('../shared/enroll')(own);
const phone = require('../shared/phoneLink')(own);

exports.list = async (req, res) => {
  const q = String(req.query.q || '').trim();
  res.render('blo/voters', { voters: await Voter.list(q, req.blo.id), q });
};

exports.newForm = (req, res) => res.render('blo/voter-form');

// Step 1 (multipart + JSON jawab): details + photo save, voter 'pending' rehta hai jab tak fingerprint register na ho
exports.apiCreate = async (req, res) => {
  const photo = req.file ? req.file.filename : null;
  try {
    const d = parseVoter(req.body);
    const v = await Voter.create({ ...d, photo, bloId: req.blo.id });
    res.json({ ok: true, id: v.id, code: v.code });
  } catch (e) {
    Photo.remove(photo);
    if (e.code === 'ER_DUP_ENTRY') throw new AppError('This mobile number is already registered', 409);
    throw e;
  }
};

exports.show = async (req, res) => {
  const v = await own(req);
  res.render('blo/voter-show', { v, creds: await Credential.forVoter(v.id) });
};

exports.editForm = async (req, res) => res.render('blo/voter-edit', { v: await own(req) });

exports.update = async (req, res) => {
  const newPhoto = req.file ? req.file.filename : null;
  try {
    const v = await own(req);
    const d = parseVoter(req.body);
    await Voter.update(v.id, { ...d, photo: newPhoto || v.photo });
    if (newPhoto) Photo.remove(v.photo); // purani photo hata do
    res.flash('success', 'Voter details updated.');
    res.json({ ok: true, redirect: `${res.locals.base}/voters/${v.id}` });
  } catch (e) {
    Photo.remove(newPhoto);
    if (e.code === 'ER_DUP_ENTRY') throw new AppError('This mobile number is already registered to another voter', 409);
    throw e;
  }
};

exports.photo = async (req, res) => Photo.send(res, await own(req));

exports.regOptions = enroll.regOptions;
exports.regVerify = enroll.regVerify;
exports.phoneLink = phone.link;
exports.status = phone.status;
