const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const P = require('../utils/photo');

const upload = multer({
  storage: multer.diskStorage({
    destination: P.DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(png|jpe?g|webp)$/.test(file.mimetype) && /\.(png|jpe?g|webp)$/i.test(file.originalname);
    cb(ok ? null : new Error('Photo must be PNG / JPG / WEBP (max 5 MB)'), ok);
  },
});

// Voter forms fetch() se JSON jawab chahte hain, isliye error bhi JSON me
exports.voterPhoto = (req, res, next) => upload.single('photo')(req, res, (err) => {
  if (err) return res.status(400).json({ ok: false, error: err.code === 'LIMIT_FILE_SIZE' ? 'Photo is too large (max 5 MB)' : err.message });
  if (req.file && !P.sniff(req.file.path)) {
    P.remove(req.file.filename);
    return res.status(400).json({ ok: false, error: 'That file is not a valid image' });
  }
  next();
});
