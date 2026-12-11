import { motion, notify } from './shared.js';

// Component craft in the browser (plan 0004). Every state a crafted component
// shows is already in the stylesheet; this module adds only what a stylesheet
// cannot know: where a fine pointer is (the lantern, the card tilt and the
// dock's lean, C44), the keyboard patterns of tabs and reordering, and the
// specimen demos that walk a component through its states. Frozen pictures are
// inert and never touched. Travel is spent only in the Full tier (C17).

const fine = matchMedia('(hover: hover) and (pointer: fine)');
const live = (element) => !element.closest('[inert]');
const isFull = () => motion.effective === 'full';
const rootStyle = getComputedStyle(document.documentElement);
const limit = (name, fallback) => parseFloat(rootStyle.getPropertyValue(name)) || fallback;
const clamp = (value) => Math.max(-1, Math.min(1, value));
const durationOf = (name) => {
  const value = rootStyle.getPropertyValue(name).trim();
  return value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000 || 240;
};

// One pointer reading per frame, as the offset from the surface's centre in the
// range -1..1 on each axis.
function followPointer(surface, paint, reset) {
  let frame = 0;
  let last = null;
  surface.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !fine.matches || !isFull()) return;
    last = event;
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      const box = surface.getBoundingClientRect();
      const x = clamp((last.clientX - box.left - box.width / 2) / (box.width / 2));
      const y = clamp((last.clientY - box.top - box.height / 2) / (box.height / 2));
      paint(x, y, box);
    });
  });
  surface.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    reset();
  });
}

// lanternFollow (C44): the lantern sits under the pointer and a card leans
// toward it by at most --craft-card-tilt.
function lanterns() {
  const tilt = limit('--craft-card-tilt', 3);
  for (const surface of document.querySelectorAll('[data-lantern]')) {
    if (!live(surface)) continue;
    const tilts = surface.hasAttribute('data-tilt');
    followPointer(
      surface,
      (x, y, box) => {
        surface.style.setProperty('--lantern-dx', `${Math.round((x * box.width) / 2)}px`);
        surface.style.setProperty('--lantern-dy', `${Math.round((y * box.height) / 2)}px`);
        if (tilts) {
          surface.style.setProperty('--tilt-x', `${(-y * tilt).toFixed(2)}deg`);
          surface.style.setProperty('--tilt-y', `${(x * tilt).toFixed(2)}deg`);
        }
      },
      () => {
        for (const name of ['--lantern-dx', '--lantern-dy', '--tilt-x', '--tilt-y']) surface.style.removeProperty(name);
      },
    );
  }
}

// magneticPull: a dock item leans toward the pointer within --craft-lean, and a
// press moves the current mark, which glides there (thumbGlide).
function docks() {
  const lean = limit('--craft-lean', 3);
  for (const item of document.querySelectorAll('[data-dock-item]')) {
    if (!live(item)) continue;
    followPointer(
      item,
      (x, y) => {
        item.style.setProperty('--lean-x', `${(x * lean).toFixed(1)}px`);
        item.style.setProperty('--lean-y', `${(Math.min(0, y) * lean - lean / 2).toFixed(1)}px`);
      },
      () => {
        item.style.removeProperty('--lean-x');
        item.style.removeProperty('--lean-y');
      },
    );
    item.addEventListener('click', () => {
      for (const other of item.parentElement.querySelectorAll('[data-dock-item]')) other.removeAttribute('aria-current');
      item.setAttribute('aria-current', 'page');
    });
  }
}

// Tabs (APG): arrows move and select in reading order, Home and End jump.
function tabs() {
  for (const list of document.querySelectorAll('[data-tabs] [role="tablist"]')) {
    if (!live(list)) continue;
    const all = [...list.querySelectorAll('[role="tab"]')];
    const panel = list.parentElement.querySelector('[role="tabpanel"]');
    const select = (tab) => {
      for (const other of all) {
        other.setAttribute('aria-selected', String(other === tab));
        other.tabIndex = other === tab ? 0 : -1;
      }
      panel.setAttribute('aria-labelledby', tab.id);
      panel.textContent = tab.dataset.panel ?? panel.textContent;
    };
    list.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) select(tab);
    });
    list.addEventListener('keydown', (event) => {
      const index = all.indexOf(document.activeElement);
      if (index < 0) return;
      const forward = getComputedStyle(list).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const backward = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
      const next = { [forward]: index + 1, [backward]: index - 1, Home: 0, End: all.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const tab = all[(next + all.length) % all.length];
      select(tab);
      tab.focus();
    });
  }
}

// dragLift: a row is moved by its grip, with the pointer or the arrow keys; a
// neighbour that gives way glides to its new place in Full.
function reorders() {
  for (const list of document.querySelectorAll('[data-reorder]')) {
    if (!live(list)) continue;
    const move = (row, before) => {
      const neighbours = [...list.children].filter((child) => child !== row);
      const from = new Map(neighbours.map((child) => [child, child.getBoundingClientRect().top]));
      list.insertBefore(row, before);
      if (!isFull()) return;
      for (const [child, top] of from) {
        const shift = top - child.getBoundingClientRect().top;
        if (shift) child.animate([{ translate: `0 ${shift}px` }, { translate: '0 0' }], { duration: durationOf('--motion-state'), easing: 'cubic-bezier(.2,0,0,1)' });
      }
    };
    const announce = (row) => {
      const position = [...list.children].indexOf(row) + 1;
      notify(`${row.querySelector('strong').textContent} moved to stop ${position} of ${list.children.length}`);
    };
    list.addEventListener('keydown', (event) => {
      const grip = event.target.closest('.simt-grip');
      if (!grip || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const row = grip.closest('li');
      const target = event.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling?.nextElementSibling;
      if (event.key === 'ArrowUp' && !target) return;
      if (event.key === 'ArrowDown' && !row.nextElementSibling) return;
      move(row, target ?? null);
      grip.focus();
      announce(row);
    });
    list.addEventListener('pointerdown', (event) => {
      const grip = event.target.closest('.simt-grip');
      if (!grip || event.button !== 0) return;
      const row = grip.closest('li');
      grip.setPointerCapture(event.pointerId);
      row.classList.add('is-held');
      const follow = (moveEvent) => {
        const previous = row.previousElementSibling;
        const next = row.nextElementSibling;
        const middle = (element) => {
          const box = element.getBoundingClientRect();
          return box.top + box.height / 2;
        };
        if (previous && moveEvent.clientY < middle(previous)) move(row, previous);
        else if (next && moveEvent.clientY > middle(next)) move(row, next.nextElementSibling);
      };
      const release = () => {
        row.classList.remove('is-held');
        grip.removeEventListener('pointermove', follow);
        announce(row);
      };
      grip.addEventListener('pointermove', follow);
      grip.addEventListener('lostpointercapture', release, { once: true });
    });
  }
}

// A specimen's own button walks it through a state and back.
function demos() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest?.('[data-toggle-pressed], [data-toggle-expanded], [data-clear]');
    if (!target || !live(target)) return;
    if (target.hasAttribute('data-toggle-pressed')) target.setAttribute('aria-pressed', String(target.getAttribute('aria-pressed') !== 'true'));
    if (target.hasAttribute('data-toggle-expanded')) target.setAttribute('aria-expanded', String(target.getAttribute('aria-expanded') !== 'true'));
    if (target.hasAttribute('data-clear')) {
      const input = target.parentElement.querySelector('input');
      input.value = '';
      input.focus();
    }
  });

  // The primary action: pending keeps the label, then confirms, then rests.
  for (const button of document.querySelectorAll('[data-demo-cycle]')) {
    const label = button.querySelector('.simt-label');
    const said = button.closest('.gallery-live-stage')?.querySelector('[data-demo-status]');
    const rest = label.textContent;
    button.addEventListener('click', () => {
      if (button.hasAttribute('aria-busy') || button.dataset.state) return;
      button.setAttribute('aria-busy', 'true');
      if (said) said.textContent = 'Sending the report…';
      setTimeout(() => {
        button.removeAttribute('aria-busy');
        button.dataset.state = 'confirmed';
        label.textContent = 'Report sent';
        if (said) said.textContent = 'Report sent.';
        setTimeout(() => {
          delete button.dataset.state;
          label.textContent = rest;
          if (said) said.textContent = '';
        }, 2400);
      }, 1400);
    });
  }

  // routeChange: the toast arrives once per result.
  for (const demo of document.querySelectorAll('[data-toast-demo]')) {
    const toast = demo.querySelector('.simt-toast');
    const title = toast.querySelector('strong');
    demo.querySelector('.simt-action').addEventListener('click', () => {
      title.textContent = 'Route saved';
      toast.classList.remove('is-arriving');
      void toast.offsetWidth;
      toast.classList.add('is-arriving');
    });
  }

  // successBloom: the mark lands once and one ring leaves it.
  for (const button of document.querySelectorAll('[data-bloom]')) {
    const mark = button.parentElement.querySelector('.simt-complete');
    const text = mark.querySelector('.simt-complete-text');
    button.addEventListener('click', () => {
      const done = mark.dataset.state === 'confirmed';
      mark.classList.remove('is-blooming');
      if (done) {
        delete mark.dataset.state;
        text.textContent = 'Ridge trail · 48 tiles';
        return;
      }
      void mark.offsetWidth;
      mark.dataset.state = 'confirmed';
      mark.classList.add('is-blooming');
      text.textContent = 'Route downloaded';
    });
  }

  // numberRoll: only the digits that changed roll, and the value is announced.
  for (const button of document.querySelectorAll('[data-ticker-next]')) {
    const ticker = button.parentElement.querySelector('[data-ticker]');
    const spoken = button.parentElement.querySelector('[data-ticker-text]');
    let value = 2418;
    button.addEventListener('click', () => {
      value = Math.max(1000, Math.min(9999, value + Math.round((Math.random() - 0.35) * 160)));
      [...String(value)].forEach((digit, index) => ticker.children[index].style.setProperty('--d', digit));
      spoken.textContent = `${value} metres`;
    });
  }
}

// liveRipple and marqueeDrift run only on screen, on a visible tab, and only
// in Full; a reading arrives every four seconds and ripples once.
function ambient() {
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
      badge.classList.remove('is-reading');
      void badge.offsetWidth;
      badge.classList.add('is-reading');
    }
  }, 4000);
}

export function init() {
  lanterns();
  docks();
  tabs();
  reorders();
  demos();
  ambient();
}
