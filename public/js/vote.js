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
})();
