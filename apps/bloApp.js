const app = require('./base')('blo');
app.use('/', require('../routes/blo'));
require('./errors')(app);
module.exports = app;
