const wantsJson = (req) => (req.headers['content-type'] || '').includes('json') || (req.headers.accept || '').includes('application/json');

module.exports = (app) => {
  app.use((req, res) => {
    if (wantsJson(req)) return res.status(404).json({ ok: false, error: 'Not found' });
    res.status(404).render('error', { title: 'Not found', code: 404, message: 'The page you are looking for does not exist.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    const message = err.expose ? err.message : 'Something went wrong. Please try again.';
    if (!err.expose) console.error(err);
    if (wantsJson(req)) return res.status(status).json({ ok: false, error: message });
    res.status(status).render('error', { title: 'Error', code: status, message });
  });
};
