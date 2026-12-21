// Computer par: QR dikhao, 4-digit code dikhao, aur poll karo jab tak phone par fingerprint se approve na ho jaye
(function () {
  window.runPhoneQr = async function (cfg) {
    // cfg: { startUrl, body, pollUrl, box, onDone(data), onFail(message) }
    const d = await api(cfg.startUrl, cfg.body || {});
    const bad = !/^https:/i.test(d.url) || /^https?:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(d.url);

    cfg.box.innerHTML = '';
    cfg.box.classList.remove('d-none');
    const wrap = document.createElement('div');
    wrap.className = 'border rounded-4 p-3 text-center';
    wrap.innerHTML =
      '<div class="fw-semibold mb-1"><i class="bi bi-phone me-1"></i>Scan with your phone</div>' +
      '<div class="text-muted small mb-2">Open the phone camera, scan the QR, type this code on the phone, then touch the fingerprint sensor.</div>' +
      '<img alt="QR code" style="width:230px;height:230px;max-width:100%">' +
      '<div class="text-muted small mt-2">Code to type on phone</div>' +
      '<div class="code-box" style="font-size:2rem;letter-spacing:.35em;padding:.2rem .6rem"></div>' +
      '<div class="alert alert-warning text-start small mt-3 mb-0 d-none"><i class="bi bi-exclamation-triangle me-1"></i><b>The phone cannot open this QR.</b> The address starts with <code>http://</code> or <code>localhost</code>. Open this site with its <b>https</b> link (Render link / tunnel) on the computer.</div>' +
      '<div class="text-muted small mt-3" data-wait><span class="spinner-border spinner-border-sm me-2"></span>Waiting for fingerprint on the phone… <span data-left></span></div>';
    wrap.querySelector('img').src = d.qr;
    wrap.querySelector('.code-box').textContent = d.code;
    if (bad) wrap.querySelector('.alert').classList.remove('d-none');
    cfg.box.appendChild(wrap);

    const left = wrap.querySelector('[data-left]');
    const started = Date.now();
    let stopped = false;
    let timer = null;
    function stop() { stopped = true; if (timer) clearInterval(timer); }

    timer = setInterval(async function () {
      if (stopped) return;
      const remain = Math.max(0, d.ttl - Math.round((Date.now() - started) / 1000));
      left.textContent = '(' + Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0') + ')';
      if (remain <= 0) { stop(); wrap.querySelector('[data-wait]').textContent = 'QR expired. Press the button again for a new QR.'; if (cfg.onFail) cfg.onFail('QR expired'); return; }
      try {
        const r = await api(cfg.pollUrl, { id: d.id, secret: d.secret });
        if (r.status === 'approved') { stop(); wrap.querySelector('[data-wait]').innerHTML = '<i class="bi bi-check-circle-fill text-success me-1"></i>Approved…'; cfg.onDone(r); }
      } catch (e) {
        stop();
        wrap.querySelector('[data-wait]').textContent = e.message;
        if (cfg.onFail) cfg.onFail(e.message);
      }
    }, 2000);
    return { stop: stop };
  };
})();
