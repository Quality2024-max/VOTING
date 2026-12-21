const pad = (n) => String(n).padStart(2, '0');
exports.fmt = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
exports.fmtInput = (d) => {
  if (!d) return '';
  d = new Date(d);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
exports.parseDT = (s) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s || '') ? s.replace('T', ' ') + ':00' : null);
exports.electionStatus = (e, now = new Date()) => {
  if (now < new Date(e.start_time)) return 'upcoming';
  if (now > new Date(e.end_time)) return 'ended';
  return 'live';
};
