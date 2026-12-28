(() => {
  'use strict';
  if (document.getElementById('new-year-effects')) return;

  const banner = document.createElement('div');
  banner.className = 'new-year-banner';
  banner.setAttribute('role', 'note');
  banner.innerHTML = '<span class="new-year-star" aria-hidden="true">✦</span><span>Welcome 2027 · Ride into a new year</span><span class="new-year-star" aria-hidden="true">✦</span>';
  document.body.insertBefore(banner, document.body.firstChild);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const effects = document.createElement('div');
  effects.id = 'new-year-effects';
  effects.className = 'new-year-effects';
  effects.setAttribute('aria-hidden', 'true');
  ['✦', '✧', '✦'].forEach(symbol => {
    const spark = document.createElement('span');
    spark.className = 'new-year-spark';
    spark.textContent = symbol;
    effects.appendChild(spark);
  });

  const colors = ['#f3c969', '#e8edf7', '#8bb9e8', '#e7a9b5'];
  const count = window.matchMedia('(max-width: 700px)').matches ? 16 : 28;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'new-year-confetti';
    piece.style.setProperty('--confetti-left', (Math.random() * 100) + 'vw');
    piece.style.setProperty('--confetti-width', (3 + Math.random() * 4) + 'px');
    piece.style.setProperty('--confetti-height', (6 + Math.random() * 7) + 'px');
    piece.style.setProperty('--confetti-color', colors[i % colors.length]);
    piece.style.setProperty('--confetti-rotate', (Math.random() * 180) + 'deg');
    piece.style.setProperty('--confetti-duration', (12 + Math.random() * 12) + 's');
    piece.style.setProperty('--confetti-delay', (-Math.random() * 24) + 's');
    piece.style.setProperty('--confetti-drift', ((Math.random() * 90) - 45) + 'px');
    effects.appendChild(piece);
  }
  document.body.appendChild(effects);
})();
