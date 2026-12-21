const QR = require('qrcode');
const T = require('../../utils/token');
const Credential = require('../../models/Credential');
const AppError = require('../../utils/AppError');

// Voter ke phone par fingerprint register karwane ka link/QR (Bluetooth ya Windows Hello ki zaroorat nahi).
// Link voter portal par khulta hai, isliye fingerprint usi address par banta hai jahan voter baad me login karega.
function voterOrigin(req) {
  if (process.env.VOTER_PUBLIC_URL) return process.env.VOTER_PUBLIC_URL.replace(/\/+$/, '');
  if (process.env.SINGLE_PORT === 'true') return `${req.protocol}://${req.get('host')}`;
  return `${req.protocol}://${req.hostname}:${process.env.VOTER_PORT || 3002}`;
}

module.exports = (loadVoter) => ({
  link: async (req, res) => {
    const v = await loadVoter(req);
    if (v.status === 'blocked') throw new AppError('This voter is blocked', 403);
    const token = T.sign({ v: v.id, r: 'e' }, '20m');
    const url = `${voterOrigin(req)}/enroll/${token}`;
    const qr = await QR.toDataURL(url, { margin: 1, width: 320, errorCorrectionLevel: 'M' });
    res.json({ ok: true, url, qr });
  },
  status: async (req, res) => {
    const v = await loadVoter(req);
    const creds = await Credential.forVoter(v.id);
    res.json({ ok: true, devices: creds.length, status: v.status });
  },
});
