(() => {
  'use strict';
  if (document.getElementById('christmas-lights')) return;

  const lights = document.createElement('div');
  lights.id = 'christmas-lights';
  lights.className = 'christmas-lights';
  lights.setAttribute('aria-hidden', 'true');

  const wire = document.createElement('span');
  wire.className = 'christmas-wire';
  lights.appendChild(wire);

  const colors = ['red', 'green', 'gold', 'blue'];
  for (let i = 0; i < 28; i++) {
    const bulb = document.createElement('span');
    bulb.className = 'christmas-bulb christmas-bulb-' + colors[i % colors.length];
    bulb.style.setProperty('--bulb-delay', (-(i % 7) * 0.23) + 's');
    lights.appendChild(bulb);
  }
  document.body.appendChild(lights);

  const snow = document.createElement('div');
  snow.id = 'christmas-snow';
  snow.className = 'christmas-snow';
  snow.setAttribute('aria-hidden', 'true');

  const flakes = window.matchMedia('(max-width: 700px)').matches ? 14 : 24;
  for (let i = 0; i < flakes; i++) {
    const flake = document.createElement('span');
    flake.className = 'christmas-flake';
    flake.textContent = '❄';
    flake.style.setProperty('--snow-left', (Math.random() * 100) + 'vw');
    flake.style.setProperty('--snow-size', (8 + Math.random() * 9) + 'px');
    flake.style.setProperty('--snow-duration', (13 + Math.random() * 17) + 's');
    flake.style.setProperty('--snow-delay', (-Math.random() * 28) + 's');
    flake.style.setProperty('--snow-drift', ((Math.random() * 70) - 35) + 'px');
    flake.style.setProperty('--snow-opacity', (0.28 + Math.random() * 0.42).toFixed(2));
    snow.appendChild(flake);
  }
  document.body.appendChild(snow);
})();
