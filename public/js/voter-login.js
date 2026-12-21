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
})();
