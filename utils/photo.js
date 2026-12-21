const fs = require('fs');
const path = require('path');
const AppError = require('./AppError');

// Photos public folder me nahi, private `storage/voter-photos` me rehti hain.
// Sirf login ke baad /voters/:id/photo route se dikhti hain.
const DIR = path.join(__dirname, '..', 'storage', 'voter-photos');
fs.mkdirSync(DIR, { recursive: true });

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

// file ke pehle bytes dekh kar asli image type confirm karna (sirf extension/mimetype par bharosa nahi)
function sniff(file) {
  const fd = fs.openSync(file, 'r');
  const b = Buffer.alloc(12);
  fs.readSync(fd, b, 0, 12, 0);
  fs.closeSync(fd);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return '.jpg';
  if (b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return '.webp';
  return null;
}

const remove = (name) => { if (name) fs.unlink(path.join(DIR, path.basename(name)), () => {}); };

// Authenticated photo response (admin ya us voter ko add karne wala BLO)
function send(res, voter) {
  if (!voter || !voter.photo) throw new AppError('No photo', 404);
  const file = path.join(DIR, path.basename(voter.photo));
  if (!fs.existsSync(file)) throw new AppError('No photo', 404);
  res.set('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
  res.set('Cache-Control', 'private, max-age=300');
  res.sendFile(file);
}

module.exports = { DIR, sniff, remove, send };
