const jwt = require('jsonwebtoken');
const { verifyAuthenticationResponse } = require('@simplewebauthn/server');
const Credential = require('../models/Credential');
const AppError = require('./AppError');

const rpName = process.env.RP_NAME || 'SecureVote';
const rpID = process.env.RP_ID || 'localhost';
const origins = (process.env.ORIGINS || 'http://localhost:3001,http://localhost:3002').split(',').map((s) => s.trim()).filter(Boolean);

// AUTO_RP=true (sirf testing): rpID/origin request ke host se nikalte hain, taaki tunnel URL badalne par .env na badalna pade
const autoRp = process.env.AUTO_RP === 'true';

// WA_ATTACHMENT: 'platform' = sirf laptop/phone ka built-in fingerprint (Windows Hello / Touch ID)
//                'any'      = platform + phone (QR/Bluetooth) + security key  (purane laptop ke liye)
// WA_UV: 'required' (default, fingerprint/PIN zaroori) ya 'preferred'
const attachment = process.env.WA_ATTACHMENT === 'any' ? undefined : 'platform';
const userVerification = process.env.WA_UV === 'preferred' ? 'preferred' : 'required';
function rp(req) {
  if (!autoRp) return { rpID, origins };
  return { rpID: req.hostname, origins: [`${req.protocol}://${req.get('host')}`] };
}

const toB64u = (b) => Buffer.from(b).toString('base64url');
const fromB64u = (s) => new Uint8Array(Buffer.from(s, 'base64url'));

// Challenge ek chhote (5 min) signed JWT cookie me rehta hai
function setChallenge(res, name, data) {
  res.cookie(name, jwt.sign(data, process.env.JWT_SECRET, { expiresIn: '5m' }), {
    httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 5 * 60 * 1000,
  });
}
function readChallenge(req, name) {
  try { return jwt.verify(req.cookies[name], process.env.JWT_SECRET); } catch (e) { return null; }
}
const clearChallenge = (res, name) => res.clearCookie(name);

const allowList = (creds) => creds.map((c) => ({
  id: fromB64u(c.credential_id),
  type: 'public-key',
  transports: c.transports ? c.transports.split(',') : undefined,
}));

// Assertion verify karke matching credential row return karta hai
async function verifyForVoter(assertion, expectedChallenge, voterId, req) {
  const R = rp(req);
  if (!assertion || !assertion.id) throw new AppError('Fingerprint data missing', 400);
  const cred = await Credential.byCredentialId(assertion.id);
  if (!cred || cred.voter_id !== voterId) throw new AppError('Fingerprint not recognised for this voter', 401);
  let v;
  try {
    v = await verifyAuthenticationResponse({
      response: assertion,
      expectedChallenge,
      expectedOrigin: R.origins,
      expectedRPID: R.rpID,
      authenticator: {
        credentialID: fromB64u(cred.credential_id),
        credentialPublicKey: fromB64u(cred.public_key),
        counter: Number(cred.counter),
        transports: cred.transports ? cred.transports.split(',') : undefined,
      },
      requireUserVerification: userVerification === 'required',
    });
  } catch (e) {
    throw new AppError('Fingerprint verification failed', 401);
  }
  if (!v.verified) throw new AppError('Fingerprint verification failed', 401);
  await Credential.touch(cred.id, v.authenticationInfo.newCounter);
  return cred;
}

module.exports = { attachment, userVerification, rp, rpName, rpID, origins, toB64u, fromB64u, setChallenge, readChallenge, clearChallenge, allowList, verifyForVoter };
