import { motion, notify } from './shared.js';

// The living lab (plan 0003 X06). The page reads completely without this: the
// stage is drawn in the default seed's theme and every value is in a table. This
// module runs the layer. A preset seed applies the theme the build derived; a
// colour of the reader's own loads the seed engine on that first choice (C32,
// C41). Nothing here loops: the aurora is the page's one ambient motion and it
// pauses off screen and in a hidden tab (C27, C40), and every other motif runs
// once, when the reader or a reading asks for it (C31).

const ROLES = ['background', 'surface', 'raised', 'highest', 'text', 'muted', 'line', 'action', 'onAction', 'accentText', 'live', 'success', 'focus', 'boundary'];
const WATCH = ['background', 'text', 'faint', 'line', 'bearing'];
const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const press = (buttons, chosen) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));
const full = () => motion.effective === 'full';

export function init() {
  const data = JSON.parse($('[data-lab-data]').textContent);
  const stage = $('[data-lab-stage]');
  const watch = $('.lab-watch');
  const report = $('[data-lab-report]');
  const presets = $$('[data-lab-preset]');
  const profiles = $$('[data-lab-profile]');
  const state = { seed: presets[0].dataset.labPreset, profile: 'deepSpace' };
  const themes = new Map(Object.entries(data.presets));
  let engine = null;

  // C41: one seed, every profile. A preset is already derived; a custom seed is
  // derived by the published engine, loaded once.
  const derive = async (seed) => {
    if (themes.has(seed)) return themes.get(seed);
    engine ??= import(data.engine);
    const { themeFromSeed, seedReport } = await engine;
    const theme = themeFromSeed(seed);
    const said = (profile) => {
      const { weakest, actionLabel } = seedReport(profile);
      return `Weakest text pair ${weakest.ratio}:1 · action label ${actionLabel}:1 · every role solved, none tuned by hand`;
    };
    const derived = { ...theme, report: { deepSpace: said(theme.deepSpace), daylight: said(theme.daylight) } };
    themes.set(seed, derived);
    return derived;
  };
  const apply = async () => {
    const { seed, profile } = state;
    let theme;
    try {
      theme = await derive(seed);
    } catch {
      notify('The seed engine could not load. Check the connection and try again.');
      return;
    }
    if (seed !== state.seed || profile !== state.profile) return;
    for (const role of ROLES) stage.style.setProperty(`--l-${kebab(role)}`, theme[profile][role]);
    for (const role of WATCH) watch.style.setProperty(`--w-${kebab(role)}`, theme.watchAmbient[role]);
    report.textContent = theme.report[profile];
  };
  for (const button of presets)
    button.addEventListener('click', () => {
      state.seed = button.dataset.labPreset;
      $('[data-lab-seed]').value = state.seed;
      press(presets, button);
      apply();
    });
  for (const button of profiles)
    button.addEventListener('click', () => {
      state.profile = button.dataset.labProfile;
      press(profiles, button);
      apply();
    });
  let frame = 0;
  $('[data-lab-seed]').addEventListener('input', (event) => {
    state.seed = event.target.value.toUpperCase();
    press(presets, presets.find((b) => b.dataset.labPreset === state.seed));
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(apply);
  });

  // C38: haptics follow the device; sound is off until the reader turns it on.
  const senses = data.senses;
  const senseStatus = $('[data-lab-sense-status]');
  let lastBuzz = 0;
  let audio = null;
  const buzz = (name) => {
    const pattern = senses.haptics[name];
    if (!pattern || !navigator.vibrate) return false;
    const now = performance.now();
    if (now - lastBuzz < senses.cooldown) return true;
    lastBuzz = now;
    return navigator.vibrate(pattern);
  };
  const play = (name) => {
    const earcon = senses.earcons[name];
    if (!audio || !earcon) return;
    const start = audio.currentTime + 0.01;
    for (const [note, at, length, gain] of earcon.notes) {
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      const t0 = start + at / 1000;
      const t1 = t0 + length / 1000;
      osc.type = earcon.wave;
      osc.frequency.value = senses.scale[note];
      amp.gain.setValueAtTime(0, t0);
      amp.gain.linearRampToValueAtTime(Math.min(gain, senses.peak), t0 + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(amp).connect(audio.destination);
      osc.start(t0);
      osc.stop(t1 + 0.02);
    }
  };
  const feel = (motif) => {
    const pair = senses.motifs[motif];
    if (!pair) return;
    if (pair.haptic) buzz(pair.haptic);
    if (pair.earcon) play(pair.earcon);
  };
  for (const button of $$('[data-lab-haptic]'))
    button.addEventListener('click', () => {
      const felt = buzz(button.dataset.labHaptic);
      senseStatus.textContent = felt
        ? `${button.dataset.labHaptic}: sent to the vibration motor.`
        : 'This browser gives the web no vibration motor, so the haptic is shown, not felt. On Android Chrome it plays.';
    });
  const earconButtons = $$('[data-lab-earcon]');
  const sound = $('[data-lab-sound]');
  sound.addEventListener('click', () => {
    const on = sound.getAttribute('aria-pressed') !== 'true';
    if (on) audio = new AudioContext();
    else {
      audio?.close().catch(() => {});
      audio = null;
    }
    sound.setAttribute('aria-pressed', String(on));
    sound.textContent = on ? 'Sound on' : 'Sound off';
    for (const button of earconButtons) button.setAttribute('aria-disabled', String(!on));
  });
  for (const button of earconButtons)
    button.addEventListener('click', () => {
      if (!audio) {
        senseStatus.textContent = 'Sound is off. Turn it on to hear the earcons.';
        return;
      }
      play(button.dataset.labEarcon);
      senseStatus.textContent = `${button.dataset.labEarcon}: played once.`;
    });

  // numberRoll: each digit is a cell of its own, so a changed digit rolls inside
  // its cell on the smooth spring and its neighbours never move.
  const tickers = $$('[data-lab-ticker]').map((el) => {
    const draw = (value) => {
      const text = value.toFixed(1);
      el.setAttribute('aria-label', `${text} km`);
      const cells = [...text];
      while (el.children.length < cells.length) {
        const cell = document.createElement('span');
        cell.className = 'lab-digit';
        cell.setAttribute('aria-hidden', 'true');
        cell.innerHTML = `<span>${[...'0123456789.'].map((c) => `<i>${c}</i>`).join('')}</span>`;
        el.append(cell);
      }
      if (el.firstChild?.nodeType === 3) el.firstChild.remove();
      while (el.children.length > cells.length) el.lastElementChild.remove();
      cells.forEach((c, i) => {
        el.children[i].classList.toggle('is-point', c === '.');
        el.children[i].style.setProperty('--d', c === '.' ? 10 : Number(c));
      });
    };
    let value = Number(el.dataset.value);
    draw(value);
    return (step) => draw((value = Math.round((value + step) * 10) / 10));
  });
  const ripple = $('[data-lab-ripple]');
  $('[data-lab-reading]').addEventListener('click', () => {
    const step = Math.round(Math.random() * 8 + 1) / 10;
    tickers.forEach((advance) => advance(step));
    ripple.removeAttribute('data-ripple');
    void ripple.offsetWidth;
    ripple.setAttribute('data-ripple', '');
    feel('numberRoll');
  });

  // capsuleMorph and successBloom: one press, one settled state.
  const capsule = $('[data-lab-capsule]');
  capsule.addEventListener('click', () => {
    const open = capsule.getAttribute('aria-expanded') !== 'true';
    capsule.setAttribute('aria-expanded', String(open));
    capsule.querySelector('.lab-capsule-detail').setAttribute('aria-hidden', String(!open));
    feel('capsuleMorph');
  });
  for (const button of $$('[data-lab-complete]'))
    button.addEventListener('click', () => {
      const done = button.getAttribute('aria-pressed') !== 'true';
      for (const twin of $$('[data-lab-complete]')) {
        twin.setAttribute('aria-pressed', String(done));
        twin.textContent = done ? (twin.classList.contains('lab-action') ? 'Route saved' : 'Saved') : twin.classList.contains('lab-action') ? 'Save route' : 'Save';
      }
      $('[data-lab-mark]').dataset.state = done ? 'done' : '';
      if (done) feel('successBloom');
      else feel('contactPress');
    });
  const wrist = $('[data-lab-wrist]');
  wrist.addEventListener('click', () => {
    const down = wrist.getAttribute('aria-pressed') !== 'true';
    wrist.setAttribute('aria-pressed', String(down));
    watch.dataset.labWrist = down ? 'down' : 'up';
  });

  // magneticPull and parallaxDrift ask for a fine pointer and the Full tier; on
  // touch or under Reduced and Static they never start (C17, P14).
  const fine = matchMedia('(pointer: fine)');
  // Pointer work is written at most once a frame, from the latest event.
  const perFrame = (write) => {
    let pending = null;
    return (event) => {
      if (pending === null) requestAnimationFrame(() => (write(pending), (pending = null)));
      pending = event;
    };
  };
  const LEAN_PX = 3;
  const dock = $('[data-lab-dock]');
  dock.addEventListener(
    'pointermove',
    perFrame((event) => {
      if (!fine.matches || !full()) return;
      for (const button of dock.children) {
        const box = button.getBoundingClientRect();
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / 64);
        button.style.setProperty('--mx', `${((dx / 64) * LEAN_PX * near).toFixed(2)}px`);
        button.style.setProperty('--my', `${((dy / 64) * LEAN_PX * near).toFixed(2)}px`);
      }
    }),
  );
  dock.addEventListener('pointerleave', () => {
    for (const button of dock.children) {
      button.style.removeProperty('--mx');
      button.style.removeProperty('--my');
    }
  });
  // C39: the class the window is in. Wall also needs a window with no fine
  // pointer, so a wide desk keeps the desktop budget.
  const formFor = (width) => data.forms.filter(({ width: [from], pointer }) => from <= width && (!pointer || !fine.matches)).at(-1);
  const hero = $('[data-lab-hero]');
  hero.addEventListener(
    'pointermove',
    perFrame((event) => {
      if (!fine.matches || !full()) return;
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--px', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      hero.style.setProperty('--py', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
      hero.style.setProperty('--parallax', `${formFor(innerWidth).budget.parallaxPx}px`);
    }),
  );
  // When input stops, every plane returns to rest on the gentle spring.
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--px', '0');
    hero.style.setProperty('--py', '0');
  });

  // auroraFlow: the one ambient motion, paused off screen, in a hidden tab and on
  // Save-Data (C27, C40).
  const ambient = $('[data-lab-ambient]');
  let inView = true;
  const tick = () => (ambient.dataset.ambient = inView && document.visibilityState === 'visible' && !navigator.connection?.saveData ? 'running' : 'paused');
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    tick();
  }).observe(hero);
  document.addEventListener('visibilitychange', tick);

  // Springs, materials and form factors.
  const springs = $('.lab-springs');
  const release = $('[data-lab-release]');
  release.addEventListener('click', () => {
    const out = springs.dataset.labSprings !== 'released';
    springs.dataset.labSprings = out ? 'released' : 'rest';
    release.setAttribute('aria-pressed', String(out));
    release.textContent = out ? 'Return' : 'Release';
  });
  const pane = $('.lab-window');
  const materials = $$('[data-lab-material]');
  for (const button of materials)
    button.addEventListener('click', () => {
      pane.dataset.material = button.dataset.labMaterial;
      press(materials, button);
    });
  const reduce = $('[data-lab-reduce]');
  reduce.addEventListener('click', () => {
    const on = reduce.getAttribute('aria-pressed') !== 'true';
    reduce.setAttribute('aria-pressed', String(on));
    $('.lab-materials').dataset.labTransparency = on ? 'reduced' : 'full';
  });
  const width = $('[data-lab-width]');
  const showWidth = () => {
    const px = Number(width.value);
    const form = formFor(px);
    $('[data-lab-width-out]').textContent = `${px} px · ${form.label}`;
    $('[data-lab-ruler-mark]').style.setProperty('--at', (px / Number(width.max)).toFixed(4));
    for (const row of $$('[data-lab-form-row]')) row.toggleAttribute('data-current', row.dataset.labFormRow === form.name);
    for (const part of $$('[data-lab-form]')) part.toggleAttribute('data-current', part.dataset.labForm === form.name);
  };
  width.addEventListener('input', showWidth);
  width.value = String(Math.min(Number(width.max), Math.max(Number(width.min), innerWidth)));
  showWidth();
}
