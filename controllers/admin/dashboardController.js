const Voter = require('../../models/Voter');
const Election = require('../../models/Election');
const { electionStatus } = require('../../utils/format');

exports.index = async (req, res) => {
  const [stats, elections] = await Promise.all([Voter.stats(), Election.all()]);
  const withStatus = elections.map((e) => ({ ...e, status: electionStatus(e) }));
  res.render('admin/dashboard', {
    stats,
    live: withStatus.filter((e) => e.status === 'live'),
    recent: withStatus.slice(0, 6),
  });
};
