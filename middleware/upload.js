const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../public/uploads/symbols'),
  filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + path.extname(file.originalname).toLowerCase()),
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(png|jpe?g|webp)$/.test(file.mimetype) && /\.(png|jpe?g|webp)$/i.test(file.originalname);
    cb(ok ? null : new Error('Symbol sirf PNG / JPG / WEBP (max 2MB) hona chahiye'), ok);
  },
});

exports.symbol = (req, res, next) => upload.single('symbol')(req, res, (err) => {
  if (err) { res.flash('danger', err.message); return res.redirect('back'); }
  next();
});
