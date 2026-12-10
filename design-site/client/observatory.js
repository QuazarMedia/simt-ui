import { copyText, motion, notify, rootEl } from './shared.js';

// Interactive Observatory on the overview: RTL toggle, the true-north bearing
// instrument (C20, M03) and the surface and choreography studio (C09, C17, C31).
export function init() {
  const observatory = document.querySelector('[data-observatory]');
  initDirection(observatory);
  initDial(observatory);
  initStudio(observatory);
}

function initDirection(observatory) {
  const buttons = [...observatory.querySelectorAll('[data-set-dir]')];
  const sync = () => {
    const dir = rootEl.dir === 'rtl' ? 'rtl' : 'ltr';
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.setDir === dir));
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      rootEl.dir = button.dataset.setDir;
      sync();
      notify(`Direction: ${button.dataset.setDir.toUpperCase()} (compass stays true north)`);
    });
  }
  // A back/forward cache restore keeps the flipped document; the pills follow it.
  window.addEventListener('pageshow', sync);
  sync();
}

function initDial(observatory) {
  const instrument = observatory.querySelector('.lab-instrument');
  const range = observatory.querySelector('[data-lab-heading]');
  const needle = observatory.querySelector('[data-lab-needle]');
  const targetMark = observatory.querySelector('[data-lab-target]');
  const arc = observatory.querySelector('[data-lab-arc]');
  const arcGradient = observatory.querySelector('#lab-turn');
  const headingValue = observatory.querySelector('[data-lab-heading-val]');
  const headingCode = observatory.querySelector('[data-lab-heading-code]');
  const targetValue = observatory.querySelector('[data-lab-target-val]');
  const turnBadge = observatory.querySelector('[data-lab-turn]');
  const targetButtons = [...observatory.querySelectorAll('[data-lab-target-set]')];
  const readout = observatory.querySelector('.lab-dial-readout');
  if (!range || !needle || !targetMark || !arc) return;
  let heading = Number(range.value);
  let target = Number(targetButtons.find((b) => b.getAttribute('aria-pressed') === 'true')?.dataset.labTargetSet ?? 110);
  const padDeg = (n) => `${String(((n % 360) + 360) % 360).padStart(3, '0')}°`;
  const onDial = (deg) => {
    const r = (deg * Math.PI) / 180;
    return [160 + 128 * Math.sin(r), 160 - 128 * Math.cos(r)].map((v) => v.toFixed(1));
  };
  const render = () => {
    needle.setAttribute('transform', `rotate(${heading} 160 160)`);
    targetMark.setAttribute('transform', `rotate(${target} 160 160)`);
    headingValue.textContent = padDeg(heading);
    headingCode.textContent = padDeg(heading);
    targetValue.textContent = padDeg(target);
    const delta = ((target - heading + 540) % 360) - 180;
    const abs = Math.abs(delta);
    const locked = abs <= 2;
    if (instrument) instrument.dataset.locked = String(locked);
    range.setAttribute('aria-valuetext', `Heading ${padDeg(heading)}, ${locked ? 'aligned on target' : `turn ${abs} degrees ${delta > 0 ? 'clockwise' : 'counter-clockwise'}`}${staleLabel ? ', stale reading' : ''}`);
    if (locked) {
      turnBadge.textContent = abs === 0 ? 'Aligned on target' : 'Aligned · detent';
      arc.setAttribute('d', '');
      return;
    }
    turnBadge.textContent = `Turn ${abs}° ${delta > 0 ? 'CW' : 'CCW'}`;
    const [sx, sy] = onDial(heading);
    const [ex, ey] = onDial(target);
    arc.setAttribute('d', `M${sx} ${sy}A128 128 0 0 ${delta > 0 ? 1 : 0} ${ex} ${ey}`);
    if (arcGradient) {
      arcGradient.setAttribute('x1', sx);
      arcGradient.setAttribute('y1', sy);
      arcGradient.setAttribute('x2', ex);
      arcGradient.setAttribute('y2', ey);
    }
  };
  // dataStale (C31): the heading is a live reading, and a live reading ages.
  // After 30 s without input it is no longer fresh, so it dims (an opacity step,
  // observatory.less) and one label is inserted beside it, never faded in, so a
  // stale reading is never briefly readable as a fresh one. It never pulses:
  // a stale value has not become urgent. Any input refreshes it.
  const STALE_AFTER = 30_000;
  let staleLabel = null;
  let staleTimer = 0;
  const goStale = () => {
    staleLabel = Object.assign(document.createElement('small'), { className: 'lab-stale', textContent: 'Stale · 30 s' });
    readout?.append(staleLabel);
    readout?.setAttribute('data-stale', '');
    render();
  };
  const refresh = () => {
    clearTimeout(staleTimer);
    staleTimer = setTimeout(goStale, STALE_AFTER);
    if (!staleLabel) return;
    staleLabel.remove();
    staleLabel = null;
    readout?.removeAttribute('data-stale');
  };
  range.addEventListener('input', () => {
    heading = Number(range.value);
    refresh();
    render();
  });
  for (const button of targetButtons) {
    button.addEventListener('click', () => {
      target = Number(button.dataset.labTargetSet);
      for (const other of targetButtons) other.setAttribute('aria-pressed', String(other === button));
      refresh();
      render();
    });
  }
  refresh();
  render();
}

function initStudio(observatory) {
  const stage = observatory.querySelector('[data-lab-stage]');
  const card = observatory.querySelector('[data-lab-card]');
  if (!stage || !card) return;
  const radiusOut = observatory.querySelector('[data-lab-radius-readout]');
  const spaceOut = observatory.querySelector('[data-lab-space-readout]');
  const timingOut = observatory.querySelector('[data-lab-timing-readout]');
  const spaceMap = { compact: '--space-16', standard: '--space-24', generous: '--space-32' };
  const motifMap = { feedback: ['150ms', 'standard'], state: ['300ms', 'emphasis'], context: ['500ms', 'entrance'] };
  let activeMotif = 'state';
  let auditionTimer = 0;
  const group = (attribute, apply) => {
    const buttons = [...observatory.querySelectorAll(`[${attribute}]`)];
    for (const button of buttons) {
      button.addEventListener('click', () => {
        apply(button.getAttribute(attribute));
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      });
    }
  };
  group('data-lab-radius', (radius) => {
    stage.dataset.radius = radius;
    radiusOut.textContent = `--radius-${radius}`;
  });
  group('data-lab-density', (density) => {
    stage.dataset.density = density;
    spaceOut.textContent = spaceMap[density];
  });
  group('data-lab-motif', (motif) => {
    activeMotif = motif;
    const [duration, ease] = motifMap[motif];
    timingOut.textContent = `${duration} · ${ease}`;
  });
  observatory.querySelector('[data-lab-trigger]')?.addEventListener('click', () => {
    if (motion.effective === 'static') {
      notify('Static tier active: final state applied immediately (C17)');
      return;
    }
    const [duration, ease] = motifMap[activeMotif];
    card.style.transitionDuration = `var(--motion-${activeMotif})`;
    card.style.transitionTimingFunction = `var(--ease-${ease})`;
    card.classList.add('is-auditioning');
    clearTimeout(auditionTimer);
    auditionTimer = setTimeout(() => card.classList.remove('is-auditioning'), Number.parseInt(duration, 10) + 60);
    // Reduced removes spatial travel, so the audition there is honest about
    // being a state change without movement rather than claiming a motion ran.
    notify(
      motion.effective === 'reduced'
        ? `Reduced tier: ${activeMotif} applied without travel (C17)`
        : `Auditioned ${activeMotif} motif (${duration}, ${ease})`,
    );
  });
  observatory.querySelector('[data-lab-copy-vars]')?.addEventListener('click', () => {
    const [, ease] = motifMap[activeMotif];
    copyText(
      `border-radius: var(--radius-${stage.dataset.radius}); padding: var(${spaceMap[stage.dataset.density]}); transition: transform var(--motion-${activeMotif}) var(--ease-${ease});`,
      'Design CSS snippet',
    );
  });
}
