const Election = require('../models/Election');
const Ballot = require('../models/Ballot');
const AppError = require('./AppError');
const { electionStatus } = require('./format');

// Vote dene layak hai ya nahi — normal vote aur phone-QR vote dono yahi use karte hain
exports.ensureVotable = async (voter, eid) => {
  const e = await Election.find(eid);
  if (!e) throw new AppError('Election not found', 404);
  if (!(await Election.eligible(e.id, voter.id))) throw new AppError('You are not on the voter list for this election', 403);
  if (electionStatus(e) !== 'live') throw new AppError('Voting is not open for this election', 403);
  if (await Election.hasVoted(e.id, voter.id)) throw new AppError('You have already voted in this election', 409);
  return e;
};

exports.castBallot = async (electionId, voterId, candidateId) => {
  try {
    await Ballot.cast(electionId, voterId, candidateId);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new AppError('You have already voted in this election', 409);
    throw err;
  }
};
