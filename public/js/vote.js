(function () {
  const base = document.body.dataset.base || '';
  const eid = document.getElementById('ballot').dataset.election;
  const castBtn = document.getElementById('castBtn');
  const selText = document.getElementById('selText');
  const modalEl = document.getElementById('confirmModal');
  const modal = new bootstrap.Modal(modalEl);
  const confirmBtn = document.getElementById('confirmBtn');
  const msg = document.getElementById('voteMsg');
  let selected = null;

  document.querySelectorAll('.cand').forEach(function (card) {
    card.querySelector('input').addEventListener('change', function () {
      document.querySelectorAll('.cand').forEach(function (c) { c.classList.remove('selected'); });
      card.classList.add('selected');
      selected = { id: card.dataset.id, name: card.dataset.name, party: card.dataset.party, symbol: card.dataset.symbol };
      selText.innerHTML = 'Selected: <b>' + card.querySelector('.cand-name').textContent + '</b>';
      castBtn.disabled = false;
    });
  });

  castBtn.addEventListener('click', function () {
    if (!selected) return;
    document.getElementById('mName').textContent = selected.name;
    document.getElementById('mParty').textContent = selected.party;
    document.getElementById('mSymbol').src = selected.symbol;
    msg.classList.add('d-none');
    modal.show();
  });

  confirmBtn.addEventListener('click', async function () {
    confirmBtn.disabled = true;
    msg.classList.add('d-none');
    try {
      checkWebAuthn();
      const { options } = await api(base + '/elections/' + eid + '/vote/options');
      let assertion;
      try { assertion = await SimpleWebAuthnBrowser.startAuthentication(options); } catch (e) { throw new Error(waError(e)); }
      const r = await api(base + '/elections/' + eid + '/vote', { candidateId: selected.id, assertion: assertion });
      window.location.href = r.redirect;
    } catch (err) {
      showAlert(msg, 'danger', err.message);
      confirmBtn.disabled = false;
    }
  });

  // ---- Computer par: phone ke fingerprint se vote confirm (QR) ----
  const qrBtn = document.getElementById('confirmQrBtn');
  const qrBox = document.getElementById('voteQrBox');
  let qrRun = null;
  qrBtn.addEventListener('click', async function () {
    if (!selected) return;
    msg.classList.add('d-none');
    if (qrRun) qrRun.stop();
    qrBtn.disabled = true;
    try {
      qrRun = await runPhoneQr({
        startUrl: base + '/elections/' + eid + '/vote/qr/start', body: { candidateId: selected.id },
        pollUrl: base + '/elections/' + eid + '/vote/qr/poll', box: qrBox,
        onDone: function (r) { window.location.href = r.redirect; },
        onFail: function () { qrBtn.disabled = false; },
      });
      qrBtn.disabled = false;
      qrBtn.innerHTML = '<i class="bi bi-arrow-repeat me-2"></i>New QR';
    } catch (err) {
      showAlert(msg, 'danger', err.message);
      qrBtn.disabled = false;
    }
  });
  modalEl.addEventListener('hidden.bs.modal', function () { if (qrRun) qrRun.stop(); qrBox.classList.add('d-none'); qrBox.innerHTML = ''; });
})();
