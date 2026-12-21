// Phone par: QR khulne ke baad code type karo + fingerprint se approve karo
(function () {
  const root = document.getElementById('approveRoot');
  const btn = document.getElementById('approveBtn');
  if (!root || !btn) return;
  const base = document.body.dataset.base || '';
  const id = root.dataset.id;
  const codeInput = document.getElementById('approveCode');
  const msg = document.getElementById('msg');

  btn.addEventListener('click', async function () {
    msg.classList.add('d-none');
    const code = codeInput.value.trim();
    if (!/^\d{4}$/.test(code)) { showAlert(msg, 'danger', 'Type the 4-digit code shown on your computer.'); return; }
    btn.disabled = true;
    try {
      checkWebAuthn();
      const { options } = await api(base + '/approve/' + id + '/options', { code: code });
      let assertion;
      try { assertion = await SimpleWebAuthnBrowser.startAuthentication(options); } catch (e) { throw new Error(waError(e)); }
      await api(base + '/approve/' + id + '/verify', { assertion: assertion });
      document.getElementById('formBox').classList.add('d-none');
      document.getElementById('okBox').classList.remove('d-none');
    } catch (err) {
      showAlert(msg, 'danger', err.message);
      btn.disabled = false;
    }
  });
})();
