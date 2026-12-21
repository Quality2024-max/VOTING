const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const wrap = require('../utils/wrap');
const { bloAuth } = require('../middleware/auth');
const photo = require('../middleware/photo');

const auth = wrap.all(require('../controllers/blo/authController'));
const dash = wrap.all(require('../controllers/blo/dashboardController'));
const voter = wrap.all(require('../controllers/blo/voterController'));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => { res.flash('danger', 'Too many attempts. Try again in 15 minutes.'); res.redirect(res.locals.base + '/login'); } });

router.get('/login', auth.loginPage);
router.post('/login', loginLimiter, auth.login);
router.post('/logout', auth.logout);

router.use(bloAuth);
router.get('/', dash.index);

// voters (sirf is BLO ke add kiye hue)
router.get('/voters', voter.list);
router.get('/voters/new', voter.newForm);
router.post('/voters/api/create', photo.voterPhoto, voter.apiCreate);
router.get('/voters/:id', voter.show);
router.get('/voters/:id/photo', voter.photo);
router.post('/voters/:id/phone-link', voter.phoneLink);
router.get('/voters/:id/status', voter.status);
router.get('/voters/:id/edit', voter.editForm);
router.post('/voters/:id/edit', photo.voterPhoto, voter.update);
router.post('/voters/:id/webauthn/options', voter.regOptions);
router.post('/voters/:id/webauthn/verify', voter.regVerify);

// elections (sirf dekhna)
router.get('/elections', dash.elections);
router.get('/elections/:id', dash.electionShow);

module.exports = router;
