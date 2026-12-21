const db = require('../config/db');

// Participation + anonymous ballot ek hi transaction me
exports.cast = async (electionId, voterId, candidateId) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('INSERT INTO vote_log(election_id,voter_id) VALUES(?,?)', [electionId, voterId]);
    await conn.query('INSERT INTO ballots(election_id,candidate_id) VALUES(?,?)', [electionId, candidateId]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

exports.tally = async (electionId) => (await db.query(
  `SELECT c.id,c.name,c.party,c.symbol,COUNT(b.id) AS votes
     FROM candidates c LEFT JOIN ballots b ON b.candidate_id=c.id
    WHERE c.election_id=? GROUP BY c.id ORDER BY votes DESC, c.name`, [electionId]))[0];
