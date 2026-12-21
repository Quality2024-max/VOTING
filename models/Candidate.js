const db = require('../config/db');
const q = async (sql, p) => (await db.query(sql, p))[0];

exports.list = (electionId) => q(
  `SELECT c.*, e.title AS election_title FROM candidates c JOIN elections e ON e.id=c.election_id
   WHERE (?=0 OR c.election_id=?) ORDER BY e.start_time DESC, c.name`, [electionId || 0, electionId || 0]);
exports.byElection = (eid) => q('SELECT * FROM candidates WHERE election_id=? ORDER BY name', [eid]);
exports.find = async (id) => (await q('SELECT * FROM candidates WHERE id=?', [id]))[0];
exports.create = (d) => db.query('INSERT INTO candidates(election_id,name,party,symbol,bio) VALUES(?,?,?,?,?)',
  [d.election_id, d.name, d.party, d.symbol, d.bio || null]);
exports.update = (id, d) => db.query('UPDATE candidates SET election_id=?,name=?,party=?,symbol=?,bio=? WHERE id=?',
  [d.election_id, d.name, d.party, d.symbol, d.bio || null, id]);
exports.remove = (id) => db.query('DELETE FROM candidates WHERE id=?', [id]);
exports.hasBallots = async (id) => (await q('SELECT 1 FROM ballots WHERE candidate_id=? LIMIT 1', [id])).length > 0;
