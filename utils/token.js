const jwt = require('jsonwebtoken');
exports.sign = (payload, expiresIn) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
exports.verify = (token) => jwt.verify(token, process.env.JWT_SECRET);
exports.cookie = (maxAge) => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  maxAge,
});
