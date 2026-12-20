import { motion } from './shared.js';

// Pointer work is written at most once a frame, from the latest event.
export function perFrame(write) {
  let pending = null;
  return (event) => {
    if (pending === null) requestAnimationFrame(() => (write(pending), (pending = null)));
    pending = event;
  };
}

// parallaxDrift (C40, P14): a fine pointer over a hero writes --px and --py,
// each from -1 to 1 across the hero, and --parallax, the travel the window's
// form factor may spend. Its planes multiply them by their depth factors in
// CSS. It runs for a fine pointer in Full only; leaving the hero, or a change of
// tier, returns every plane to rest on the gentle spring.
export function parallaxDrift(hero, travelFor) {
  const fine = matchMedia('(pointer: fine)');
  const rest = () => {
    hero.style.setProperty('--px', '0');
    hero.style.setProperty('--py', '0');
  };
  hero.addEventListener(
    'pointermove',
    perFrame((event) => {
      if (!fine.matches || motion.effective !== 'full') return;
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--px', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      hero.style.setProperty('--py', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
      hero.style.setProperty('--parallax', `${travelFor(innerWidth)}px`);
    }),
  );
  hero.addEventListener('pointerleave', rest);
  motion.subscribe(rest);
}
