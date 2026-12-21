const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const wrap = require('../utils/wrap');
const { voterAuth } = require('../middleware/auth');

const auth = wrap.all(require('../controllers/voter/authController'));
const portal = wrap.all(require('../controllers/voter/portalController'));
const enroll = wrap.all(require('../controllers/voter/enrollController'));
const phone = wrap.all(require('../controllers/voter/phoneAuthController'));

const authLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ ok: false, error: 'Too many attempts. Please wait a few minutes.' }) });

router.get('/', (req, res) => res.redirect(res.locals.base + '/dashboard'));
router.get('/login', auth.loginPage);
router.post('/auth/options', authLimiter, auth.options);
router.post('/auth/verify', authLimiter, auth.verify);
router.post('/logout', auth.logout);

// Computer par login phone ke fingerprint se (QR)
router.post('/auth/qr/start', authLimiter, phone.loginStart);
router.post('/auth/qr/poll', phone.loginPoll);
// Phone: QR scan karke approve
router.get('/approve/:id', phone.page);
router.post('/approve/:id/options', authLimiter, phone.options);
router.post('/approve/:id/verify', authLimiter, phone.verify);

// Voter ke phone par fingerprint register (BLO/admin ka 20-minute QR link)
router.get('/enroll/:token', enroll.page);
router.post('/enroll/:token/options', authLimiter, enroll.regOptions);
router.post('/enroll/:token/verify', authLimiter, enroll.regVerify);

router.use(voterAuth);
router.get('/dashboard', portal.dashboard);
router.get('/elections/:id/vote', portal.ballot);
router.post('/elections/:id/vote/options', portal.voteOptions);
router.post('/elections/:id/vote', portal.castVote);
router.post('/elections/:id/vote/qr/start', portal.voteQrStart);
router.post('/elections/:id/vote/qr/poll', portal.voteQrPoll);
router.get('/elections/:id/voted', portal.voted);
router.get('/elections/:id/results', portal.results);

module.exports = router;
