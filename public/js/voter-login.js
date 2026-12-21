(function () {
  const base = document.body.dataset.base || '';
  const input = document.getElementById('voterCode');
  const btn = document.getElementById('fpBtn');
  const msg = document.getElementById('msg');
  const form = document.getElementById('loginForm');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    msg.classList.add('d-none');
    btn.disabled = true;
    try {
      checkWebAuthn();
      const code = input.value.trim();
      if (!code) throw new Error('Enter your Voter ID');
      const { options } = await api(base + '/auth/options', { voterCode: code });
      let assertion;
      try { assertion = await SimpleWebAuthnBrowser.startAuthentication(options); } catch (err) { throw new Error(waError(err)); }
      const r = await api(base + '/auth/verify', { assertion: assertion });
      window.location.href = r.redirect;
    } catch (err) {
      showAlert(msg, 'danger', err.message);
      btn.disabled = false;
    }
  });

  // ---- Computer par: phone ke fingerprint se login (QR) ----
  const qrBtn = document.getElementById('qrLoginBtn');
  const qrPanel = document.getElementById('qrPanel');
  let qrRun = null;
  qrBtn.addEventListener('click', async function () {
    msg.classList.add('d-none');
    const code = input.value.trim();
    if (!code) { showAlert(msg, 'danger', 'Enter your Voter ID first'); input.focus(); return; }
    if (qrRun) qrRun.stop();
    qrBtn.disabled = true;
    try {
      qrRun = await runPhoneQr({
        startUrl: base + '/auth/qr/start', body: { voterCode: code }, pollUrl: base + '/auth/qr/poll', box: qrPanel,
        onDone: function (r) { window.location.href = r.redirect; },
        onFail: function () { qrBtn.disabled = false; qrBtn.innerHTML = '<i class="bi bi-qr-code-scan me-2"></i>Show a new QR'; },
      });
      qrBtn.disabled = false;
      qrBtn.innerHTML = '<i class="bi bi-arrow-repeat me-2"></i>New QR';
    } catch (err) {
      showAlert(msg, 'danger', err.message);
      qrBtn.disabled = false;
    }
  });
})();
