const crypto = require('crypto');

// Computer par shuru hui "phone se approve karo" requests (login / vote).
// Chhoti umar (3 min) ki hoti hain, isliye memory me rakhna kaafi hai (ek server instance).
const store = new Map();
const TTL = 3 * 60 * 1000;
const MAX = 5000;
const rnd = (n) => crypto.randomBytes(n).toString('base64url');

exports.TTL_SECONDS = TTL / 1000;

exports.create = (data) => {
  if (store.size >= MAX) throw Object.assign(new Error('Server busy, try again in a minute'), { status: 503, expose: true });
  const r = {
    id: rnd(18),                       // QR me jata hai (phone ke liye)
    secret: rnd(18),                   // sirf computer ke paas rehta hai (poll karne ke liye)
    code: String(crypto.randomInt(0, 10000)).padStart(4, '0'), // computer screen par dikhta hai, phone par type karna hota hai
    tries: 0, codeOk: false, challenge: null, status: 'pending',
    expires: Date.now() + TTL,
    ...data,
  };
  store.set(r.id, r);
  return r;
};

exports.get = (id) => {
  const r = store.get(String(id || ''));
  if (!r) return null;
  if (r.expires < Date.now()) { store.delete(r.id); return null; }
  return r;
};

exports.secretOk = (r, secret) => {
  const a = Buffer.from(String(secret || ''));
  const b = Buffer.from(r.secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

exports.remove = (id) => store.delete(id);

setInterval(() => { const now = Date.now(); for (const [k, r] of store) if (r.expires < now) store.delete(k); }, 60 * 1000).unref();
