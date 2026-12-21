const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const wrap = require('../utils/wrap');
const { adminAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const photo = require('../middleware/photo');

const auth = wrap.all(require('../controllers/admin/authController'));
const dash = wrap.all(require('../controllers/admin/dashboardController'));
const voter = wrap.all(require('../controllers/admin/voterController'));
const cand = wrap.all(require('../controllers/admin/candidateController'));
const elec = wrap.all(require('../controllers/admin/electionController'));
const blo = wrap.all(require('../controllers/admin/bloController'));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => { res.flash('danger', 'Too many attempts. Try again in 15 minutes.'); res.redirect(res.locals.base + '/login'); } });

router.get('/login', auth.loginPage);
router.post('/login', loginLimiter, auth.login);
router.post('/logout', auth.logout);

router.use(adminAuth);
router.get('/', dash.index);

// voters
router.get('/voters', voter.list);
router.get('/voters/new', voter.newForm);
router.post('/voters/api/create', photo.voterPhoto, voter.apiCreate);
router.get('/voters/:id', voter.show);
router.get('/voters/:id/photo', voter.photo);
router.post('/voters/:id/phone-link', voter.phoneLink);
router.get('/voters/:id/status', voter.status);
router.post('/voters/:id/webauthn/options', voter.regOptions);
router.post('/voters/:id/webauthn/verify', voter.regVerify);
router.post('/voters/:id/status', voter.setStatus);
router.post('/voters/:id/devices/:cid/delete', voter.removeDevice);
router.post('/voters/:id/delete', voter.remove);

// BLOs (Block Level Officers)
router.get('/blos', blo.list);
router.get('/blos/new', blo.newForm);
router.post('/blos', blo.create);
router.get('/blos/:id/edit', blo.editForm);
router.post('/blos/:id', blo.update);
router.post('/blos/:id/password', blo.resetPassword);
router.post('/blos/:id/status', blo.setStatus);
router.post('/blos/:id/delete', blo.remove);

// candidates
router.get('/candidates', cand.list);
router.get('/candidates/new', cand.newForm);
router.post('/candidates', upload.symbol, cand.create);
router.get('/candidates/:id/edit', cand.editForm);
router.post('/candidates/:id', upload.symbol, cand.update);
router.post('/candidates/:id/delete', cand.remove);

// elections
router.get('/elections', elec.list);
router.get('/elections/new', elec.newForm);
router.post('/elections', elec.create);
router.get('/elections/:id', elec.show);
router.get('/elections/:id/edit', elec.editForm);
router.post('/elections/:id', elec.update);
router.post('/elections/:id/delete', elec.remove);
router.post('/elections/:id/voters/add', elec.addVoters);
router.post('/elections/:id/voters/add-all', elec.addAllVoters);
router.post('/elections/:id/voters/:vid/remove', elec.removeVoter);
router.get('/elections/:id/results', elec.results);
router.post('/elections/:id/publish', elec.publish);

module.exports = router;
