import { motion, rootEl } from './shared.js';

// Gallery one-shot filmstrip playback (C31, C17). A run plays the stills once and
// returns to them; nothing loops and nothing is left moving.
export function init() {
  const strips = [...document.querySelectorAll('[data-filmstrip]')].map((frames) => {
    const strip = frames.closest('.filmstrip');
    return {
      strip,
      parts: [...frames.querySelectorAll('.filmstrip-frame')],
      play: strip.querySelector('[data-play]'),
      status: strip.querySelector('[data-play-status]'),
      staticNote: strip.querySelector('.gallery-static-note'),
      timer: 0,
      index: 0,
      stepMs: 75,
    };
  });
  const playable = (current) => {
    const level = motion.effective;
    current.play.setAttribute('aria-disabled', level === 'static' ? 'true' : 'false');
    current.play.disabled = false;
    if (current.staticNote) current.staticNote.hidden = level !== 'static';
    return level !== 'static';
  };
  let running = null;
  const settle = (current) => {
    if (!current) return;
    for (const part of current.parts) delete part.dataset.current;
    delete current.strip.dataset.playing;
    clearTimeout(current.timer);
    current.timer = 0;
    running = null;
    playable(current);
    current.status.textContent = `Played once and returned to the stills. ${current.strip.dataset.motif} does not loop and nothing is left moving.`;
  };
  const step = (current) => {
    if (current.index >= current.parts.length) return settle(current);
    current.parts.forEach((part, at) => {
      if (at === current.index) part.dataset.current = 'true';
      else delete part.dataset.current;
    });
    current.index += 1;
    current.timer = setTimeout(() => step(current), current.stepMs);
  };
  const start = (current) => {
    if (running && running !== current) settle(running);
    if (!playable(current)) {
      current.status.textContent = 'The Static tier applies, so this motif does not run. The stills above are its steps.';
      return;
    }
    running = current;
    current.index = 0;
    clearTimeout(current.timer);
    const duration = Number.parseFloat(
      getComputedStyle(rootEl).getPropertyValue(`--motion-${current.strip.dataset.durationRole}`),
    );
    current.stepMs = Math.max(60, duration / current.parts.length || 75);
    current.strip.dataset.playing = 'true';
    current.status.textContent = `Playing ${current.strip.dataset.motif} once, ${motion.effective === 'reduced' ? 'as a crossfade' : 'in full'}.`;
    step(current);
  };
  motion.subscribe(() => {
    if (running && motion.effective === 'static') settle(running);
    for (const current of strips) playable(current);
  });
  for (const current of strips) {
    current.play.addEventListener('click', () => (running === current ? settle(current) : start(current)));
  }
  // One callback can carry several strips' entries; reading only the first let a
  // run that scrolled away keep going whenever another strip reported with it.
  const onScreen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (running && running.strip === entry.target && !entry.isIntersecting) settle(running);
      }
    },
    { threshold: 0.2 },
  );
  for (const current of strips) onScreen.observe(current.strip);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' && running) settle(running);
  });
}
