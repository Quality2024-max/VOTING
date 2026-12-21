const db = require('../config/db');
const crypto = require('crypto');
const q = async (sql, p) => (await db.query(sql, p))[0];

exports.create = async ({ name, mobile, email, dob, address, photo, bloId }) => {
  for (let i = 0; i < 5; i++) {
    const code = 'VTR' + crypto.randomInt(100000, 999999);
    try {
      const [r] = await db.query(
        'INSERT INTO voters(voter_code,name,mobile,email,dob,address,photo,blo_id) VALUES(?,?,?,?,?,?,?,?)',
        [code, name, mobile, email || null, dob || null, address || null, photo || null, bloId || null]
      );
      return { id: r.insertId, code };
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY' && /voter_code/.test(e.message)) continue;
      throw e;
    }
  }
  throw new Error('Could not generate a unique voter id');
};

// bloId: 0/undefined = sab voters (admin), warna sirf us BLO ke add kiye hue voters
exports.list = (search = '', bloId = 0) => {
  const like = `%${search}%`;
  return q(
    `SELECT v.*, b.name AS blo_name, b.blo_code,
            (SELECT COUNT(*) FROM voter_credentials c WHERE c.voter_id=v.id) AS devices
       FROM voters v LEFT JOIN blos b ON b.id=v.blo_id
      WHERE (?=0 OR v.blo_id=?)
        AND (?='' OR v.name LIKE ? OR v.mobile LIKE ? OR v.voter_code LIKE ?)
      ORDER BY v.id DESC`,
    [bloId || 0, bloId || 0, search, like, like, like]
  );
};
exports.findWithBlo = async (id) => (await q(
  'SELECT v.*, b.name AS blo_name, b.blo_code FROM voters v LEFT JOIN blos b ON b.id=v.blo_id WHERE v.id=?', [id]))[0];
exports.update = (id, { name, mobile, email, dob, address, photo }) => db.query(
  'UPDATE voters SET name=?,mobile=?,email=?,dob=?,address=?,photo=? WHERE id=?',
  [name, mobile, email || null, dob || null, address || null, photo || null, id]);
exports.bloStats = async (bloId) => (await q(
  `SELECT COUNT(*) total,
          SUM(status='active') active,
          SUM(status='pending') pending,
          SUM(status='blocked') blocked
     FROM voters WHERE blo_id=?`, [bloId]))[0];
exports.find = async (id) => (await q('SELECT * FROM voters WHERE id=?', [id]))[0];
exports.findByCode = async (code) => (await q('SELECT * FROM voters WHERE voter_code=?', [code]))[0];
exports.setStatus = (id, status) => db.query('UPDATE voters SET status=? WHERE id=?', [status, id]);
exports.remove = (id) => db.query('DELETE FROM voters WHERE id=?', [id]);
exports.hasVotedAnywhere = async (id) => (await q('SELECT 1 FROM vote_log WHERE voter_id=? LIMIT 1', [id])).length > 0;
exports.activeNotInElection = (electionId) => q(
  `SELECT id,voter_code,name FROM voters
    WHERE status='active' AND id NOT IN (SELECT voter_id FROM election_voters WHERE election_id=?)
    ORDER BY name`, [electionId]);
exports.stats = async () => (await q(
  `SELECT (SELECT COUNT(*) FROM voters) voters,
          (SELECT COUNT(*) FROM voters WHERE status='active') activeVoters,
          (SELECT COUNT(*) FROM candidates) candidates,
          (SELECT COUNT(*) FROM elections) elections,
          (SELECT COUNT(*) FROM vote_log) votes`))[0];
