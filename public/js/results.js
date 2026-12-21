(function () {
  const el = document.getElementById('resultChart');
  if (!el || !window.Chart) return;
  const labels = JSON.parse(el.dataset.labels || '[]');
  const votes = JSON.parse(el.dataset.votes || '[]');
  const colors = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#ef4444', '#14b8a6'];
  new Chart(el, {
    type: 'doughnut',
    data: { labels: labels, datasets: [{ data: votes, backgroundColor: colors, borderWidth: 0 }] },
    options: { cutout: '68%', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } } } },
  });
})();
