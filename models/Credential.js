const db = require('../config/db');
exports.forVoter = async (voterId) => (await db.query('SELECT * FROM voter_credentials WHERE voter_id=? ORDER BY id', [voterId]))[0];
exports.byCredentialId = async (cid) => (await db.query('SELECT * FROM voter_credentials WHERE credential_id=?', [cid]))[0][0];
exports.add = (o) => db.query(
  'INSERT INTO voter_credentials(voter_id,credential_id,public_key,counter,transports,label) VALUES(?,?,?,?,?,?)',
  [o.voterId, o.credentialId, o.publicKey, o.counter, o.transports || null, o.label || null]
);
exports.touch = (id, counter) => db.query('UPDATE voter_credentials SET counter=?, last_used_at=NOW() WHERE id=?', [counter, id]);
exports.remove = (id, voterId) => db.query('DELETE FROM voter_credentials WHERE id=? AND voter_id=?', [id, voterId]);
