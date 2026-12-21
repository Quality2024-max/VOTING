// Admin: BLO create form — random password generator
(function () {
  const btn = document.getElementById('genPass');
  const input = document.getElementById('bloPass');
  if (!btn || !input) return;
  btn.addEventListener('click', function () {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%';
    const buf = new Uint32Array(12);
    crypto.getRandomValues(buf);
    input.value = Array.from(buf, function (n) { return chars[n % chars.length]; }).join('');
  });
})();
