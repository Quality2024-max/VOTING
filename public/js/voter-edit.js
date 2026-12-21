// BLO: voter details + (nayi) photo save
(function () {
  const form = document.getElementById('editForm');
  if (!form) return;
  const btn = document.getElementById('saveBtn');
  const msg = document.getElementById('formMsg');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    btn.disabled = true;
    msg.classList.add('d-none');
    try {
      const d = await postForm(form.dataset.action, await buildVoterFormData(form));
      window.location.href = d.redirect;
    } catch (err) {
      showAlert(msg, 'danger', '<i class="bi bi-exclamation-triangle me-1"></i>' + err.message);
      btn.disabled = false;
    }
  });
})();
