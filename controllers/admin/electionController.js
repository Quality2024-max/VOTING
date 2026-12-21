const Election = require('../../models/Election');
const Candidate = require('../../models/Candidate');
const Voter = require('../../models/Voter');
const Ballot = require('../../models/Ballot');
const AppError = require('../../utils/AppError');
const { parseDT, electionStatus } = require('../../utils/format');
const { build } = require('../../utils/results');

const fromBody = (b) => ({
  title: String(b.title || '').trim(),
  description: String(b.description || '').trim(),
  start_time: parseDT(b.start_time),
  end_time: parseDT(b.end_time),
});
const invalid = (d) => {
  if (d.title.length < 3) return 'Election title is required.';
  if (!d.start_time || !d.end_time) return 'Start and end date-time are required.';
  if (d.end_time <= d.start_time) return 'End time must be after start time.';
  return null;
};
const load = async (id) => {
  const e = await Election.find(id);
  if (!e) throw new AppError('Election not found', 404);
  return e;
};

exports.list = async (req, res) => {
  const items = (await Election.all()).map((e) => ({ ...e, status: electionStatus(e) }));
  res.render('admin/elections', { items });
};

exports.newForm = (req, res) => res.render('admin/election-form', { e: null });

exports.create = async (req, res) => {
  const d = fromBody(req.body);
  const err = invalid(d);
  if (err) { res.flash('danger', err); return res.redirect(res.locals.base + '/elections/new'); }
  const id = await Election.create(d);
  res.flash('success', 'Election scheduled. Now add candidates and election members.');
  res.redirect(`${res.locals.base}/elections/${id}`);
};

exports.editForm = async (req, res) => res.render('admin/election-form', { e: await load(req.params.id) });

exports.update = async (req, res) => {
  const e = await load(req.params.id);
  const d = fromBody(req.body);
  const err = invalid(d);
  if (err) { res.flash('danger', err); return res.redirect(`${res.locals.base}/elections/${e.id}/edit`); }
  await Election.update(e.id, d);
  res.flash('success', 'Election updated.');
  res.redirect(`${res.locals.base}/elections/${e.id}`);
};

exports.remove = async (req, res) => {
  const e = await load(req.params.id);
  if ((await Election.votesCount(e.id)) > 0) {
    res.flash('danger', 'Votes are already recorded; this election cannot be deleted.');
    return res.redirect(`${res.locals.base}/elections/${e.id}`);
  }
  await Election.remove(e.id);
  res.flash('success', 'Election deleted.');
  res.redirect(res.locals.base + '/elections');
};

exports.show = async (req, res) => {
  const e = await load(req.params.id);
  const [candidates, members, available, votes] = await Promise.all([
    Candidate.byElection(e.id), Election.votersOf(e.id), Voter.activeNotInElection(e.id), Election.votesCount(e.id),
  ]);
  res.render('admin/election-show', { e, status: electionStatus(e), candidates, members, available, votes });
};

// ----- election members -----
exports.addVoters = async (req, res) => {
  const e = await load(req.params.id);
  let ids = req.body.voter_ids || [];
  if (!Array.isArray(ids)) ids = [ids];
  ids = ids.map(Number).filter(Boolean);
  await Election.addVoters(e.id, ids);
  res.flash(ids.length ? 'success' : 'warning', ids.length ? `${ids.length} voter(s) added.` : 'Select at least one voter.');
  res.redirect(`${res.locals.base}/elections/${e.id}`);
};
exports.addAllVoters = async (req, res) => {
  const e = await load(req.params.id);
  await Election.addAllActive(e.id);
  res.flash('success', 'All active voters added to this election.');
  res.redirect(`${res.locals.base}/elections/${e.id}`);
};
exports.removeVoter = async (req, res) => {
  const e = await load(req.params.id);
  await Election.removeVoter(e.id, req.params.vid);
  res.flash('success', 'Voter removed (voters who already voted are kept).');
  res.redirect(`${res.locals.base}/elections/${e.id}`);
};

// ----- counting + result -----
exports.results = async (req, res) => {
  const e = await load(req.params.id);
  const [rows, eligible] = await Promise.all([Ballot.tally(e.id), Election.eligibleCount(e.id)]);
  res.render('admin/results', { e, status: electionStatus(e), r: build(rows, eligible) });
};

exports.publish = async (req, res) => {
  const e = await load(req.params.id);
  const publish = req.body.publish === '1';
  if (publish && electionStatus(e) !== 'ended') {
    res.flash('danger', 'Results can be declared only after the election has ended.');
  } else {
    await Election.setPublished(e.id, publish);
    res.flash('success', publish ? 'Result declared. Voters can now see it.' : 'Result hidden from voters.');
  }
  res.redirect(`${res.locals.base}/elections/${e.id}/results`);
};
