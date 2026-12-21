// Voter ke apne phone par: QR link khol kar fingerprint register karna
(function () {
  const root = document.getElementById('enrollRoot');
  const btn = document.getElementById('fpBtn');
  if (!root || !btn) return;
  const base = document.body.dataset.base || '';
  const token = root.dataset.token;
  const msg = document.getElementById('msg');

  btn.addEventListener('click', async function () {
    msg.classList.add('d-none');
    btn.disabled = true;
    try {
      checkWebAuthn();
      const { options } = await api(base + '/enroll/' + token + '/options');
      let attestation;
      try { attestation = await SimpleWebAuthnBrowser.startRegistration(options); } catch (e) { throw new Error(waError(e)); }
      const ua = navigator.userAgent;
      const label = /iPhone|iPad/.test(ua) ? 'iPhone / iPad' : /Android/.test(ua) ? 'Android phone' : 'Phone';
      await api(base + '/enroll/' + token + '/verify', { attestation: attestation, label: label });
      btn.classList.add('d-none');
      document.getElementById('fpLabel').classList.add('d-none');
      document.getElementById('okBox').classList.remove('d-none');
    } catch (err) {
      showAlert(msg, 'danger', err.message);
      btn.disabled = false;
    }
  });
})();
