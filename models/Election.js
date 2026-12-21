const db = require('../config/db');
const q = async (sql, p) => (await db.query(sql, p))[0];

exports.all = () => q(
  `SELECT e.*,
     (SELECT COUNT(*) FROM candidates c WHERE c.election_id=e.id) AS candidates,
     (SELECT COUNT(*) FROM election_voters ev WHERE ev.election_id=e.id) AS voters,
     (SELECT COUNT(*) FROM vote_log vl WHERE vl.election_id=e.id) AS votes
   FROM elections e ORDER BY e.start_time DESC`);
exports.find = async (id) => (await q('SELECT * FROM elections WHERE id=?', [id]))[0];
exports.create = async (d) => (await db.query(
  'INSERT INTO elections(title,description,start_time,end_time) VALUES(?,?,?,?)',
  [d.title, d.description || null, d.start_time, d.end_time]))[0].insertId;
exports.update = (id, d) => db.query(
  'UPDATE elections SET title=?,description=?,start_time=?,end_time=? WHERE id=?',
  [d.title, d.description || null, d.start_time, d.end_time, id]);
exports.remove = (id) => db.query('DELETE FROM elections WHERE id=?', [id]);
exports.setPublished = (id, v) => db.query('UPDATE elections SET results_published=? WHERE id=?', [v ? 1 : 0, id]);

// ----- election members (eligible voters) -----
exports.votersOf = (id) => q(
  `SELECT v.id,v.voter_code,v.name,v.mobile,
     (SELECT COUNT(*) FROM vote_log vl WHERE vl.election_id=ev.election_id AND vl.voter_id=v.id) AS voted
   FROM election_voters ev JOIN voters v ON v.id=ev.voter_id
   WHERE ev.election_id=? ORDER BY v.name`, [id]);
exports.addVoters = async (eid, ids) => {
  if (!ids.length) return;
  await db.query('INSERT IGNORE INTO election_voters(election_id,voter_id) VALUES ?', [ids.map((v) => [eid, v])]);
};
exports.addAllActive = (eid) => db.query(
  "INSERT IGNORE INTO election_voters(election_id,voter_id) SELECT ?,id FROM voters WHERE status='active'", [eid]);
exports.removeVoter = (eid, vid) => db.query(
  'DELETE FROM election_voters WHERE election_id=? AND voter_id=? AND voter_id NOT IN (SELECT voter_id FROM vote_log WHERE election_id=?)',
  [eid, vid, eid]);
exports.eligible = async (eid, vid) => (await q('SELECT 1 FROM election_voters WHERE election_id=? AND voter_id=?', [eid, vid])).length > 0;
exports.hasVoted = async (eid, vid) => (await q('SELECT 1 FROM vote_log WHERE election_id=? AND voter_id=?', [eid, vid])).length > 0;
exports.forVoter = (vid) => q(
  `SELECT e.*, EXISTS(SELECT 1 FROM vote_log vl WHERE vl.election_id=e.id AND vl.voter_id=?) AS voted
   FROM elections e JOIN election_voters ev ON ev.election_id=e.id AND ev.voter_id=?
   ORDER BY e.start_time DESC`, [vid, vid]);
exports.eligibleCount = async (eid) => (await q('SELECT COUNT(*) n FROM election_voters WHERE election_id=?', [eid]))[0].n;
exports.votesCount = async (eid) => (await q('SELECT COUNT(*) n FROM vote_log WHERE election_id=?', [eid]))[0].n;

// BLO ke apne voters jo is election ki list me hain + unhone vote diya ya nahi (sirf participation, choice nahi)
exports.votersOfBlo = (eid, bloId) => q(
  `SELECT v.id,v.voter_code,v.name,v.mobile,
     EXISTS(SELECT 1 FROM vote_log vl WHERE vl.election_id=ev.election_id AND vl.voter_id=v.id) AS voted
   FROM election_voters ev JOIN voters v ON v.id=ev.voter_id
   WHERE ev.election_id=? AND v.blo_id=? ORDER BY v.name`, [eid, bloId]);
