const fs = require('fs');
const path = require('path');
const Candidate = require('../../models/Candidate');
const Election = require('../../models/Election');
const AppError = require('../../utils/AppError');

const dir = path.join(__dirname, '../../public/uploads/symbols');
const dropFile = (name) => { if (name) fs.unlink(path.join(dir, name), () => {}); };

exports.list = async (req, res) => {
  const eid = Number(req.query.election) || 0;
  res.render('admin/candidates', { candidates: await Candidate.list(eid), elections: await Election.all(), eid });
};

exports.newForm = async (req, res) => {
  res.render('admin/candidate-form', {
    c: null, elections: await Election.all(), eid: Number(req.query.election) || 0,
  });
};

exports.create = async (req, res) => {
  const { election_id, name, party, bio } = req.body;
  const back = res.locals.base + '/candidates/new' + (election_id ? `?election=${election_id}` : '');
  if (!election_id || !String(name || '').trim() || !String(party || '').trim() || !req.file) {
    dropFile(req.file?.filename);
    res.flash('danger', 'Election, name, party and symbol are required.');
    return res.redirect(back);
  }
  await Candidate.create({ election_id, name: name.trim(), party: party.trim(), bio: (bio || '').trim(), symbol: req.file.filename });
  res.flash('success', 'Candidate added.');
  res.redirect(`${res.locals.base}/elections/${election_id}`);
};

exports.editForm = async (req, res) => {
  const c = await Candidate.find(req.params.id);
  if (!c) throw new AppError('Candidate not found', 404);
  res.render('admin/candidate-form', { c, elections: await Election.all(), eid: c.election_id });
};

exports.update = async (req, res) => {
  const c = await Candidate.find(req.params.id);
  if (!c) throw new AppError('Candidate not found', 404);
  const { election_id, name, party, bio } = req.body;
  if (!election_id || !String(name || '').trim() || !String(party || '').trim()) {
    dropFile(req.file?.filename);
    res.flash('danger', 'Election, name and party are required.');
    return res.redirect(`${res.locals.base}/candidates/${c.id}/edit`);
  }
  if (Number(election_id) !== c.election_id && (await Candidate.hasBallots(c.id))) {
    dropFile(req.file?.filename);
    res.flash('danger', 'Votes already recorded for this candidate; election cannot be changed.');
    return res.redirect(`${res.locals.base}/candidates/${c.id}/edit`);
  }
  await Candidate.update(c.id, {
    election_id, name: name.trim(), party: party.trim(), bio: (bio || '').trim(),
    symbol: req.file ? req.file.filename : c.symbol,
  });
  if (req.file) dropFile(c.symbol);
  res.flash('success', 'Candidate updated.');
  res.redirect(`${res.locals.base}/elections/${election_id}`);
};

exports.remove = async (req, res) => {
  const c = await Candidate.find(req.params.id);
  if (!c) throw new AppError('Candidate not found', 404);
  if (await Candidate.hasBallots(c.id)) {
    res.flash('danger', 'Votes are already recorded for this candidate; cannot delete.');
    return res.redirect(`${res.locals.base}/elections/${c.election_id}`);
  }
  await Candidate.remove(c.id);
  dropFile(c.symbol);
  res.flash('success', 'Candidate deleted.');
  res.redirect(`${res.locals.base}/elections/${c.election_id}`);
};
