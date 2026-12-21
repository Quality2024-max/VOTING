const Voter = require('../../models/Voter');
const Election = require('../../models/Election');
const Candidate = require('../../models/Candidate');
const AppError = require('../../utils/AppError');
const { electionStatus } = require('../../utils/format');

const withStatus = (list) => list.map((e) => ({ ...e, status: electionStatus(e) }));

exports.index = async (req, res) => {
  const [stats, all] = await Promise.all([Voter.bloStats(req.blo.id), Election.all()]);
  const elections = withStatus(all);
  const live = elections.filter((e) => e.status === 'live');
  // live election me is BLO ke kitne voters ne vote de diya
  for (const e of live) {
    const mine = await Election.votersOfBlo(e.id, req.blo.id);
    e.myTotal = mine.length;
    e.myVoted = mine.filter((m) => m.voted).length;
  }
  res.render('blo/dashboard', {
    stats: { total: stats.total || 0, active: Number(stats.active) || 0, pending: Number(stats.pending) || 0, blocked: Number(stats.blocked) || 0 },
    live,
    upcoming: elections.filter((e) => e.status === 'upcoming').slice(0, 4),
  });
};

exports.elections = async (req, res) => {
  const order = { live: 0, upcoming: 1, ended: 2 };
  const items = withStatus(await Election.all()).sort((a, b) => order[a.status] - order[b.status]);
  res.render('blo/elections', { items });
};

// Sirf turnout + candidates. Candidate-wise live count BLO ko nahi dikhta (election ki secrecy/integrity ke liye)
exports.electionShow = async (req, res) => {
  const e = await Election.find(req.params.id);
  if (!e) throw new AppError('Election not found', 404);
  const [candidates, eligible, votes, mine] = await Promise.all([
    Candidate.byElection(e.id), Election.eligibleCount(e.id), Election.votesCount(e.id), Election.votersOfBlo(e.id, req.blo.id),
  ]);
  res.render('blo/election-show', { e, status: electionStatus(e), candidates, eligible, votes, mine });
};
