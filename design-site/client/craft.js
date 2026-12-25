import { motion, notify } from './shared.js';

// Component craft in the browser (plan 0004). The components are web-ui's own:
// its initComponents gives them their behaviour, exactly as in a product. This
// module adds only the specimen demos that walk a component through its states
// and the ambient readings. Frozen pictures are inert and never touched.

const live = (element) => !element.closest('[inert]');
const isFull = () => motion.effective === 'full';
const rootStyle = getComputedStyle(document.documentElement);
const limit = (name, fallback) => parseFloat(rootStyle.getPropertyValue(name)) || fallback;

function demos({ completeMark, runAction, showToast, updateTicker }) {
  // The primary action: pending keeps the label, then confirms, then rests.
  for (const button of document.querySelectorAll('[data-demo-cycle]')) {
    const said = button.closest('.gallery-live-stage')?.querySelector('[data-demo-status]');
    const say = (text) => { if (said) said.textContent = text; };
    button.addEventListener('click', async () => {
      if (button.hasAttribute('aria-busy') || button.dataset.state) return;
      say('Sending the report…');
      await runAction(button, () => new Promise((resolve) => setTimeout(resolve, 1400)), { confirmed: 'Report sent' });
      say('Report sent.');
    });
  }
  // routeChange: a toast arrives once per result.
  for (const demo of document.querySelectorAll('[data-toast-demo]'))
    demo.querySelector('.simt-action').addEventListener('click', () => {
      showToast({ message: 'Route saved', tone: 'confirmed', action: { label: 'Undo', run: () => showToast({ message: 'Route removed again' }) } });
    });
  // successBloom: the mark lands once and one ring leaves it.
  for (const button of document.querySelectorAll('[data-bloom]')) {
    const mark = button.parentElement.querySelector('.simt-complete');
    button.addEventListener('click', () => {
      const done = mark.dataset.state !== 'confirmed';
      completeMark(mark, done ? 'Route downloaded' : 'Ridge trail · 48 tiles', { done });
    });
  }
  // numberRoll: only the digits that changed roll, and the value is announced.
  for (const button of document.querySelectorAll('[data-ticker-next]')) {
    const ticker = button.parentElement.querySelector('.simt-ticker');
    let value = 2418;
    button.addEventListener('click', () => {
      value = Math.max(1000, Math.min(9999, value + Math.round((Math.random() - 0.35) * 160)));
      updateTicker(ticker, value, `${value} metres`);
    });
  }
  // spineAdvance: a step a reader presses becomes the current one.
  for (const spine of [...document.querySelectorAll('.simt-spine')].filter(live))
    spine.addEventListener('click', (event) => {
      const step = event.target.closest('.simt-spine-step');
      if (!step) return;
      for (const item of spine.querySelectorAll('[aria-current]')) item.removeAttribute('aria-current');
      step.closest('li').setAttribute('aria-current', 'step');
    });
}

// liveRipple and marqueeDrift run only on screen, on a visible tab, and only
// in Full; a reading arrives every four seconds and ripples once.
function ambient({ pulseBadge }) {
  const badges = [...document.querySelectorAll('[data-live-badge]')].filter(live);
  const marquees = [...document.querySelectorAll('[data-marquee]')].filter(live);
  const seen = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) seen.add(target);
      else seen.delete(target);
      target.toggleAttribute('data-offscreen', !isIntersecting || document.hidden);
    }
  });
  for (const element of [...badges, ...marquees]) observer.observe(element);
  document.addEventListener('visibilitychange', () => {
    for (const marquee of marquees) marquee.toggleAttribute('data-offscreen', document.hidden || !seen.has(marquee));
  });
  const pace = limit('--craft-marquee-pace', 40);
  document.fonts.ready.then(() => {
    for (const marquee of marquees) {
      const travel = marquee.querySelector('.simt-marquee-track').scrollWidth;
      marquee.style.setProperty('--marquee-duration', `${Math.max(20, travel / pace).toFixed(1)}s`);
    }
  });
  if (badges.length === 0 || navigator.connection?.saveData) return;
  setInterval(() => {
    if (document.hidden || !isFull()) return;
    for (const badge of badges) {
      if (!seen.has(badge)) continue;
      pulseBadge(badge);
    }
  }, 4000);
}

// If the package cannot load, native controls and the stylesheet still do their part.
export async function init() {
  const ui = await import('/libraries/web-ui/runtime/src/index.mjs').catch(() => null);
  if (!ui) return;
  ui.initComponents(document, { announce: notify });
  demos(ui);
  ambient(ui);
}
