const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const wrap = require('../utils/wrap');
const { voterAuth } = require('../middleware/auth');

const auth = wrap.all(require('../controllers/voter/authController'));
const portal = wrap.all(require('../controllers/voter/portalController'));
const enroll = wrap.all(require('../controllers/voter/enrollController'));

const authLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ ok: false, error: 'Too many attempts. Please wait a few minutes.' }) });

router.get('/', (req, res) => res.redirect(res.locals.base + '/dashboard'));
router.get('/login', auth.loginPage);
router.post('/auth/options', authLimiter, auth.options);
router.post('/auth/verify', authLimiter, auth.verify);
router.post('/logout', auth.logout);

// Voter ke phone par fingerprint register (BLO/admin ka 20-minute QR link)
router.get('/enroll/:token', enroll.page);
router.post('/enroll/:token/options', authLimiter, enroll.regOptions);
router.post('/enroll/:token/verify', authLimiter, enroll.regVerify);

router.use(voterAuth);
router.get('/dashboard', portal.dashboard);
router.get('/elections/:id/vote', portal.ballot);
router.post('/elections/:id/vote/options', portal.voteOptions);
router.post('/elections/:id/vote', portal.castVote);
router.get('/elections/:id/voted', portal.voted);
router.get('/elections/:id/results', portal.results);

module.exports = router;
