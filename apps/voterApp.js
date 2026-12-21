const app = require('./base')('voter');
app.use('/', require('../routes/voter'));
require('./errors')(app);
module.exports = app;
