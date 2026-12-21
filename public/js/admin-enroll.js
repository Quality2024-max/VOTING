// Admin + BLO: voter add (details + photo) aur uska fingerprint register karna
//  - QR: voter apne phone se scan karke fingerprint register karta hai (Bluetooth / Windows Hello ki zaroorat nahi)
//  - This device: isi computer/phone ka fingerprint (Windows Hello / Touch ID / Android)
(function () {
  const base = document.body.dataset.base || '';
  const sw = window.SimpleWebAuthnBrowser;
  let pollTimer = null;

  function deviceLabel() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad/.test(ua)) return 'iPhone / iPad';
    if (/Android/.test(ua)) return 'Android phone';
    return 'Computer';
  }

  async function enroll(voterId) {
    checkWebAuthn();
    const { options } = await api(base + '/voters/' + voterId + '/webauthn/options');
    let attestation;
    try { attestation = await sw.startRegistration(options); } catch (e) { throw new Error(waError(e)); }
    return api(base + '/voters/' + voterId + '/webauthn/verify', { attestation: attestation, label: deviceLabel() });
  }

  async function deviceCount(voterId) {
    const r = await fetch(base + '/voters/' + voterId + '/status', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
    const d = await r.json();
    return d.devices || 0;
  }

  // QR dikhao aur intezaar karo jab tak voter apne phone par fingerprint register na kar de
  async function showQr(voterId, onDone) {
    const box = document.getElementById('qrBox');
    if (!box) throw new Error('QR is not available on this page');
    const baseline = await deviceCount(voterId);
    const d = await api(base + '/voters/' + voterId + '/phone-link');
    document.getElementById('qrImg').src = d.qr;
    document.getElementById('qrLink').value = d.url;
    const bad = !/^https:/i.test(d.url) || /^https?:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(d.url);
    document.getElementById('qrWarn').classList.toggle('d-none', !bad);
    document.getElementById('qrWait').classList.remove('d-none');
    box.classList.remove('d-none');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });

    document.getElementById('qrCopy').onclick = function () {
      navigator.clipboard.writeText(d.url).then(function () { document.getElementById('qrCopy').textContent = 'Copied ✓'; });
    };
    if (pollTimer) clearInterval(pollTimer);
    const started = Date.now();
    pollTimer = setInterval(async function () {
      try {
        if ((await deviceCount(voterId)) > baseline) { clearInterval(pollTimer); onDone(); }
        else if (Date.now() - started > 20 * 60 * 1000) {
          clearInterval(pollTimer);
          document.getElementById('qrWait').innerHTML = '<i class="bi bi-clock-history me-1"></i>QR expired. Press the button again to create a new one.';
        }
      } catch (e) { /* network hiccup, agli baar phir try */ }
    }, 3000);
  }

  // ---- Add voter page ----
  const form = document.getElementById('voterForm');
  if (form) {
    const msg = document.getElementById('formMsg');
    const done = document.getElementById('doneBox');
    const saveBtn = document.getElementById('saveBtn');
    const phoneBtn = document.getElementById('phoneBtn');
    let voterId = null;

    function finish() {
      if (pollTimer) clearInterval(pollTimer);
      form.classList.add('d-none');
      done.classList.remove('d-none');
      document.getElementById('viewLink').href = base + '/voters/' + voterId;
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const viaPhone = !!(e.submitter && e.submitter.id === 'phoneBtn');
      const btn = viaPhone ? phoneBtn : saveBtn;
      const idle = btn.innerHTML;
      saveBtn.disabled = true; phoneBtn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>' + (viaPhone ? 'Preparing QR...' : 'Waiting for fingerprint...');
      msg.classList.add('d-none');
      try {
        if (!voterId) {
          const d = await postForm(base + '/voters/api/create', await buildVoterFormData(form));
          voterId = d.id;
          form.querySelectorAll('input,textarea').forEach(function (i) { i.readOnly = true; });
          const pi = document.getElementById('photoInput'); if (pi) pi.disabled = true;
          document.getElementById('codeText').textContent = d.code;
        }
        if (viaPhone) {
          await showQr(voterId, finish);
          btn.innerHTML = '<i class="bi bi-qr-code-scan me-2"></i>New QR';
          saveBtn.disabled = false; phoneBtn.disabled = false;
        } else {
          await enroll(voterId);
          finish();
        }
      } catch (err) {
        showAlert(msg, 'danger', '<i class="bi bi-exclamation-triangle me-1"></i>' + err.message +
          (voterId ? ' <b>Voter is saved — use a button again to retry the fingerprint.</b>' : ''));
        btn.innerHTML = idle;
        saveBtn.disabled = false; phoneBtn.disabled = false;
      }
    });
  }

  // ---- Voter detail page ----
  document.querySelectorAll('[data-enroll]').forEach(function (b) {
    b.addEventListener('click', async function () {
      const msg = document.getElementById('enrollMsg');
      b.disabled = true;
      try {
        await enroll(b.dataset.enroll);
        window.location.reload();
      } catch (err) {
        showAlert(msg, 'danger', err.message);
        b.disabled = false;
      }
    });
  });
  document.querySelectorAll('[data-phone-link]').forEach(function (b) {
    b.addEventListener('click', async function () {
      const msg = document.getElementById('enrollMsg');
      b.disabled = true;
      try {
        await showQr(b.dataset.phoneLink, function () { window.location.reload(); });
      } catch (err) {
        showAlert(msg, 'danger', err.message);
      }
      b.disabled = false;
    });
  });
})();
