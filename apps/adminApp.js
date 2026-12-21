const app = require('./base')('admin');
app.use('/', require('../routes/admin'));
require('./errors')(app);
module.exports = app;
