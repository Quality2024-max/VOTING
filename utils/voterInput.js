const AppError = require('./AppError');

// Admin aur BLO dono ke voter form ki common validation
module.exports = (b) => {
  const d = {
    name: String(b.name || '').trim(),
    mobile: String(b.mobile || '').trim(),
    email: String(b.email || '').trim().toLowerCase(),
    dob: String(b.dob || '').trim(),
    address: String(b.address || '').trim(),
  };
  if (d.name.length < 2) throw new AppError('Full name is required');
  if (!/^[6-9]\d{9}$/.test(d.mobile)) throw new AppError('Enter a valid 10-digit mobile number');
  if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) throw new AppError('Enter a valid email address');
  if (d.dob) {
    const t = new Date(d.dob);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dob) || isNaN(t) || t > new Date()) throw new AppError('Enter a valid date of birth');
  }
  if (d.address.length > 255) throw new AppError('Address is too long (max 255 characters)');
  return d;
};
