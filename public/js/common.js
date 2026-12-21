// Small helpers shared by both portals
window.api = async function (url, body) {
  const r = await fetch(url, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.error || 'Request failed');
  return d;
};

window.checkWebAuthn = function () {
  // pehle HTTPS check: plain http par browser PublicKeyCredential hata deta hai, tab galat "unsupported" message aata tha
  if (!window.isSecureContext) throw new Error('Fingerprint needs HTTPS. You opened ' + location.origin + ' (plain http). Open the https:// link instead.');
  if (!window.PublicKeyCredential) throw new Error('This browser has no fingerprint (WebAuthn) support. Open the link in the latest Chrome app, not an in-app browser (WhatsApp/Instagram etc.).');
};

window.waError = function (e) {
  const n = e && e.name;
  if (n === 'NotAllowedError') return 'Fingerprint cancelled or timed out. Please try again.';
  if (n === 'InvalidStateError') return 'This device is already registered for this voter.';
  if (n === 'NotSupportedError') return 'This device has no usable fingerprint (Windows Hello not set up). Choose "Use a phone" in the browser popup, or set up Windows Hello.';
  if (n === 'SecurityError') return 'Wrong address. Open the site as http://localhost:PORT (not 127.0.0.1 or an IP) or over https.';
  return (e && e.message) || 'Something went wrong.';
};

window.showAlert = function (el, type, html) {
  el.className = 'alert alert-' + type;
  el.innerHTML = html;
  el.classList.remove('d-none');
};

document.addEventListener('DOMContentLoaded', function () {
  // fingerprint pages: clear warning if browser/page cannot use WebAuthn
  if (document.querySelector('#fpBtn, #saveBtn, [data-enroll], #castBtn')) {
    let why = null;
    if (!window.isSecureContext) why = '<b>This page is not HTTPS</b> (' + location.origin + '). Android blocks fingerprint on plain http:// addresses. Open the site via an <b>https://</b> link (e.g. a Cloudflare/ngrok tunnel) instead.';
    else if (!window.PublicKeyCredential) why = '<b>This browser has no fingerprint (WebAuthn) support.</b> Open the link in the latest <b>Chrome</b> app, not an in-app browser.';
    if (why) {
      const d = document.createElement('div');
      d.className = 'alert alert-warning';
      d.innerHTML = '<i class="bi bi-exclamation-triangle me-1"></i>' + why;
      const host = document.querySelector('.auth-card, .content, main');
      if (host) host.insertBefore(d, host.firstChild);
    }
  }
  // laptop par built-in fingerprint (Windows Hello) hai ya nahi — pehle hi bata do
  if (window.PublicKeyCredential && window.isSecureContext && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable &&
      document.querySelector('#fpBtn, #saveBtn, [data-enroll], #castBtn')) {
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function (ok) {
      if (ok) return;
      const d = document.createElement('div');
      d.className = 'alert alert-info';
      let how;
      if (document.getElementById('enrollRoot') || document.getElementById('approveRoot')) return; // phone ke pages par hint nahi
      if (document.getElementById('qrLoginBtn')) how = 'Use the <b>"Log in with your phone (QR)"</b> button below — scan the QR with your phone and touch its fingerprint sensor.';
      else if (document.getElementById('confirmQrBtn')) how = 'On the confirm screen choose <b>"Confirm using phone (QR)"</b> and approve with your phone\'s fingerprint.';
      else how = 'Use the <b>"Save &amp; show QR for voter\'s phone"</b> button — the voter scans the QR with their phone and touches its fingerprint sensor. No Bluetooth needed.';
      d.innerHTML = '<i class="bi bi-info-circle me-1"></i><b>This computer has no built-in fingerprint login (Windows Hello).</b> ' + how;
      const host = document.querySelector('.auth-card, .content, main');
      if (host) host.insertBefore(d, host.firstChild);
    }).catch(function () {});
  }
  // confirm before destructive forms
  document.querySelectorAll('form[data-confirm]').forEach(function (f) {
    f.addEventListener('submit', function (e) { if (!window.confirm(f.dataset.confirm)) e.preventDefault(); });
  });
  // mobile sidebar
  const sb = document.getElementById('sidebar'), tg = document.getElementById('sidebarToggle');
  if (sb && tg) {
    tg.addEventListener('click', function () { sb.classList.toggle('open'); });
    document.addEventListener('click', function (e) { if (sb.classList.contains('open') && !sb.contains(e.target) && !tg.contains(e.target)) sb.classList.remove('open'); });
  }
  // image preview
  document.querySelectorAll('input[type=file][data-preview]').forEach(function (inp) {
    inp.addEventListener('change', function () {
      const img = document.querySelector(inp.dataset.preview);
      if (img && inp.files[0]) { img.src = URL.createObjectURL(inp.files[0]); img.classList.remove('d-none'); }
    });
  });
  // select all checkboxes
  document.querySelectorAll('[data-check-all]').forEach(function (b) {
    b.addEventListener('change', function () {
      document.querySelectorAll(b.dataset.checkAll).forEach(function (c) { c.checked = b.checked; });
    });
  });
});
