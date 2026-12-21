// Voter photo: preview, phone-camera photo ko chhota karna (upload limit se bachne ke liye), aur form ko FormData me badalna
(function () {
  const input = document.getElementById('photoInput');
  const prev = document.getElementById('photoPrev');
  const ph = document.getElementById('photoPh');

  if (input && prev) {
    input.addEventListener('change', function () {
      const f = input.files[0];
      if (!f) return;
      prev.src = URL.createObjectURL(f);
      prev.classList.remove('d-none');
      if (ph) ph.classList.add('d-none');
    });
  }

  function resize(file, max, quality) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error('Could not process the photo')); }, 'image/jpeg', quality);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('This file is not a valid image')); };
      img.src = url;
    });
  }

  // form ke saare fields + (chhoti ki hui) photo
  window.buildVoterFormData = async function (form) {
    const fd = new FormData(form);
    const f = input && input.files[0];
    if (!f) { fd.delete('photo'); return fd; }
    try { fd.set('photo', await resize(f, 720, 0.85), 'photo.jpg'); } catch (e) { /* original file hi bhej do */ }
    return fd;
  };

  window.postForm = async function (url, fd) {
    const r = await fetch(url, { method: 'POST', body: fd, credentials: 'same-origin', headers: { Accept: 'application/json' } });
    const d = await r.json().catch(function () { return {}; });
    if (!r.ok || d.ok === false) throw new Error(d.error || 'Request failed');
    return d;
  };
})();
