import { circle } from '../../../web-ui/src/icons/data/circle.mjs';
import { map } from '../../../web-ui/src/icons/data/map.mjs';
import { search } from '../../../web-ui/src/icons/data/search.mjs';
import { user } from '../../../web-ui/src/icons/data/user.mjs';
import { esc, glyph } from '../site/html.js';

// The living lab (SIMT Design 2.5.0, plan 0003 X06).
//
// One page where the living layer runs instead of being described: a brand seed
// themes a browser, a phone and a watch at once (C41, C39), the springs release
// side by side (C36), the materials sit over a moving field (C37), and the
// haptics and earcons play on request (C38). Every number on it is read from the
// specification, so the lab cannot show a spring or a floor the documents do not
// publish.
//
// The page is complete without script. The stage is drawn in the theme the
// default seed derives, the springs, materials, senses and form factors are
// tables with their values, and the controls only add the running version. The
// preset seeds are derived here at build time, so choosing one costs nothing; a
// colour of the reader's own loads the engine on that first choice (C32).

// Seeds for the presets: SIMT's own ember, then one per hue family the engine
// has to hold, and a neutral, which takes the engine's achromatic branch.
const PRESETS = [
  ['Ember', '#FF8C42'],
  ['Ocean', '#2F6FEB'],
  ['Fern', '#1E9E6A'],
  ['Orchid', '#B34FD1'],
  ['Graphite', '#7A7A7A'],
];
// The roles a device frame paints with, and the variable each one sets.
const FRAME_ROLES = ['background', 'surface', 'raised', 'highest', 'text', 'muted', 'line', 'action', 'onAction', 'accentText', 'live', 'success', 'focus', 'boundary'];
const WATCH_ROLES = ['background', 'text', 'faint', 'line', 'bearing'];
const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function createLab(spec) {
  const { living, release } = spec;
  if (!living) return null;
  const { springs, settleMs, overshoot, materialRecords, haptics, earcons, earconLength, formFactors, motifSenses, themeFromSeed, seedReport } = living;

  const frameStyle = (profile) => FRAME_ROLES.map((role) => `--l-${kebab(role)}:${profile[role]}`).join(';');
  const watchStyle = (profile) => WATCH_ROLES.map((role) => `--w-${kebab(role)}:${profile[role]}`).join(';');
  const themes = PRESETS.map(([name, seed]) => ({ name, seed, theme: themeFromSeed(seed) }));
  const [first] = themes;
  const report = (profile) => {
    const { weakest, actionLabel } = seedReport(profile);
    return `Weakest text pair ${weakest.ratio}:1 · action label ${actionLabel}:1 · every role solved, none tuned by hand`;
  };
  // The preset themes travel as data, three profiles each, so the client never
  // derives what the build already has.
  const presetData = Object.fromEntries(
    themes.map(({ seed, theme }) => [
      seed,
      {
        deepSpace: Object.fromEntries(FRAME_ROLES.map((role) => [role, theme.deepSpace[role]])),
        daylight: Object.fromEntries(FRAME_ROLES.map((role) => [role, theme.daylight[role]])),
        watchAmbient: Object.fromEntries(WATCH_ROLES.map((role) => [role, theme.watchAmbient[role]])),
        report: { deepSpace: report(theme.deepSpace), daylight: report(theme.daylight) },
      },
    ]),
  );
  const senseData = {
    haptics: Object.fromEntries(haptics.map((h) => [h.name, h.web])),
    earcons: Object.fromEntries(earcons.map((e) => [e.name, { wave: e.wave, notes: e.notes }])),
    scale: living.EARCON_SCALE,
    peak: living.EARCON_PEAK_GAIN,
    cooldown: living.HAPTIC_COOLDOWN_MS,
    motifs: motifSenses,
  };
  const formData = formFactors.map(({ name, label, width, pointer, panes, target, budget }) => ({ name, label, width, pointer, panes, target, budget }));
  const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');

  const ticker = (value, unit) => `<strong class="lab-ticker" data-lab-ticker data-value="${value}" aria-label="${value} ${unit}">${value}</strong>`;
  const sparks = Array.from({ length: 6 }, (_, i) => `<i style="--a:${i * 60}deg"></i>`).join('');

  const browser = `<figure class="lab-device lab-browser">
    <div class="lab-chrome" aria-hidden="true"><i></i><i></i><i></i><span>trails.example</span></div>
    <div class="lab-screen">
      <div class="lab-app-bar"><b>Trails</b><span class="lab-live" data-lab-ripple><i></i>Live</span></div>
      <div class="lab-app-hero"><span>Walked today</span>${ticker('12.4', 'km')}<small>km</small></div>
      <ul class="lab-cards">
        <li class="lab-card"><b>Ridge trail</b><small>4.2 km · 1 h 10 min</small></li>
        <li class="lab-card"><b>Lake loop</b><small>6.8 km · 1 h 52 min</small></li>
      </ul>
      <nav class="lab-dock" aria-label="Command dock, illustrative" data-lab-dock>
        <button type="button" aria-label="Map">${glyph(map, 20, '')}</button>
        <button type="button" aria-label="Search">${glyph(search, 20, '')}</button>
        <button type="button" aria-label="Record">${glyph(circle, 20, '')}</button>
        <button type="button" aria-label="Profile">${glyph(user, 20, '')}</button>
      </nav>
    </div>
    <figcaption><b>Expanded</b> 840–1199 px · glass dock that leans to the pointer (magneticPull), a glint on hover (glintSweep)</figcaption>
  </figure>`;

  const phone = `<figure class="lab-device lab-phone">
    <div class="lab-screen">
      <button type="button" class="lab-capsule" data-lab-capsule aria-expanded="false" aria-label="Live activity: 12 minutes to the summit">
        <span class="lab-capsule-compact"><i></i>12 min</span>
        <span class="lab-capsule-detail" aria-hidden="true"><b>12 min to summit</b><span class="lab-progress"><i></i></span><small>3.1 km left</small></span>
      </button>
      <div class="lab-readout"><span>Distance</span>${ticker('12.4', 'km')}<small>km</small></div>
      <div class="lab-complete">
        <span class="lab-mark" data-lab-mark aria-hidden="true">${sparks}<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20"/><path d="M15 25l6 6 12-13"/></svg></span>
        <button type="button" class="lab-action" data-lab-complete aria-pressed="false">Save route</button>
      </div>
    </div>
    <figcaption><b>Compact</b> 240–599 px · the live capsule morphs (capsuleMorph), saving blooms (successBloom)</figcaption>
  </figure>`;

  const watch = `<figure class="lab-device lab-watch" data-lab-wrist="up" style="${watchStyle(first.theme.watchAmbient)}">
    <div class="lab-screen">
      <svg class="lab-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="62 100"/></svg>
      <span class="lab-watch-label">km</span>${ticker('12.4', 'km')}
      <button type="button" class="lab-watch-action" data-lab-complete aria-pressed="false">Save</button>
    </div>
    <figcaption><b>Watch</b> under 240 px · no ambient motion, no blur, no parallax (C40)
      <button type="button" class="pill" data-lab-wrist aria-pressed="false">Wrist down</button></figcaption>
  </figure>`;

  const lanes = springs
    .map(
      (spring) => `<li class="lab-lane" style="--lane-ease:var(--spring-${spring.name});--lane-ms:var(--spring-${spring.name}-duration)">
      <span class="lab-lane-name"><b>${spring.name}</b> ${spring.role}</span>
      <span class="lab-track"><i class="lab-puck"></i></span>
      <span class="lab-lane-numbers">${settleMs(spring)} ms · ${(overshoot(spring) * 100).toFixed(1)}% overshoot</span>
    </li>`,
    )
    .join('');

  const records = materialRecords();
  const materialPills = records
    .map((m) => `<button type="button" class="pill" data-lab-material="${m.name}" aria-pressed="${m.name === 'glass'}">${m.name}</button>`)
    .join('');
  const materialRows = records
    .map(
      (m) => `<tr><th scope="row">${m.name}</th><td>${esc(m.job)}</td><td>${m.profiles.deepSpace.alpha} / ${m.profiles.deepSpace.floor}</td><td>${m.profiles.daylight.alpha} / ${m.profiles.daylight.floor}</td><td>${m.carries.join(', ') || 'no text'}</td></tr>`,
    )
    .join('');

  const hapticButtons = haptics
    .map((h) => `<button type="button" class="pill" data-lab-haptic="${h.name}" title="${esc(h.job)}">${h.name} <small>${h.web.join('·')} ms</small></button>`)
    .join('');
  const earconButtons = earcons
    .map((e) => `<button type="button" class="pill" data-lab-earcon="${e.name}" aria-disabled="true" title="${esc(e.job)}">${e.name} <small>${earconLength(e)} ms</small></button>`)
    .join('');
  const pairs = Object.entries(motifSenses)
    .map(([motif, { haptic, earcon, when }]) => `<tr><th scope="row"><code>${motif}</code></th><td>${haptic ?? '—'}</td><td>${earcon ?? '—'}</td><td>${esc(when)}</td></tr>`)
    .join('');

  const widest = 2000;
  const ruler = formFactors
    .map(({ name, width: [from, to] }) => {
      const end = Math.min(to ?? widest, widest);
      return `<li style="--from:${(from / widest).toFixed(4)};--to:${(end / widest).toFixed(4)}" data-lab-form="${name}"><span>${name}</span></li>`;
    })
    .join('');
  const budgetRows = formFactors
    .map(
      ({ name, width: [from, to], budget: b }) =>
        `<tr data-lab-form-row="${name}"><th scope="row">${name}</th><td>${from}–${to ?? '∞'} px${formFactors.find((f) => f.name === name).pointer ? ', no fine pointer' : ''}</td><td>${b.ambientMotions}</td><td>${b.blurRegions}</td><td>${b.particles}</td><td>${b.parallaxPx} px</td></tr>`,
    )
    .join('');

  function labBody({ breadcrumb }) {
    return `<main id="main-content" class="lab" data-lab>${breadcrumb}
  <section class="lab-hero" aria-labelledby="lab-title" data-lab-hero>
    <div class="lab-sky" aria-hidden="true"><i class="lab-aurora" data-lab-ambient></i><i class="lab-field"></i></div>
    <p class="eyebrow">LIVING LAB · ${esc(release.versionName)} ${release.version}</p>
    <h1 id="lab-title">One seed. Every screen.</h1>
    <p class="lab-lede">Choose a brand colour. The seed engine (C41) solves every role of a dark, a light, an astronomy and an ambient profile against its contrast target, and the browser, the phone and the watch below take that theme at once: one grammar, three form factors (C39), each spending only its own aliveness budget (C40).</p>
    <div class="lab-controls">
      <label class="lab-seed"><span>Seed</span><input type="color" value="${first.seed}" data-lab-seed></label>
      <div class="lab-presets" role="group" aria-label="Preset seeds">${themes.map(({ name, seed }, i) => `<button type="button" class="pill" data-lab-preset="${seed}" aria-pressed="${i === 0}" style="--swatch:${seed}"><i aria-hidden="true"></i>${name}</button>`).join('')}</div>
      <div class="lab-profiles" role="group" aria-label="Derived profile"><button type="button" class="pill" data-lab-profile="deepSpace" aria-pressed="true">Dark</button><button type="button" class="pill" data-lab-profile="daylight" aria-pressed="false">Light</button></div>
    </div>
    <p class="lab-report" role="status" data-lab-report>${report(first.theme.deepSpace)}</p>
  </section>
  <section class="lab-stage" aria-labelledby="lab-stage-title" data-lab-stage style="${frameStyle(first.theme.deepSpace)}">
    <div class="lab-stage-head"><h2 id="lab-stage-title">Three form factors, one theme</h2><button type="button" class="button button-secondary" data-lab-reading>A reading arrives</button></div>
    <div class="lab-devices">${browser}${phone}${watch}</div>
  </section>
  <section class="lab-section lab-springs" aria-labelledby="lab-springs-title" data-lab-springs="rest">
    <div class="lab-section-head"><h2 id="lab-springs-title">Springs, not curves</h2><button type="button" class="button button-secondary" data-lab-release aria-pressed="false">Release</button></div>
    <p>Each spring is a response and a damping ratio (C36). The CSS port is the published <code>linear()</code> curve over its settle time, so a puck below lands exactly where a Compose or SwiftUI port of the same spring lands. Reduced and Static run none of them (C17).</p>
    <ol class="lab-lanes">${lanes}</ol>
  </section>
  <section class="lab-section lab-materials" aria-labelledby="lab-materials-title" data-lab-transparency="full">
    <div class="lab-section-head"><h2 id="lab-materials-title">Materials over a living field</h2><div class="lab-material-pills" role="group" aria-label="Material">${materialPills}</div></div>
    <div class="lab-window" data-material="glass">
      <div class="lab-window-field" aria-hidden="true"><i></i><i></i><i></i><span>SIMT SIMT SIMT SIMT SIMT SIMT SIMT SIMT</span></div>
      <div class="lab-pane"><b>Ridge trail</b><span>Glass carries text, muted and accent text at a tint its floor allows, over a backdrop clamped in contrast and brightness, so the words never depend on what scrolls beneath (C37).</span></div>
    </div>
    <div class="lab-reduce"><button type="button" class="pill" data-lab-reduce aria-pressed="false">Reduce transparency</button><p>Every material resolves to its opaque role, as it does for a reader who asks for it, in astronomy red and on the watch.</p></div>
    <div class="lab-table" tabindex="0" role="region" aria-label="Materials"><table><thead><tr><th scope="col">Material</th><th scope="col">Job</th><th scope="col">Deep Space tint / floor</th><th scope="col">Daylight tint / floor</th><th scope="col">Carries</th></tr></thead><tbody>${materialRows}</tbody></table></div>
  </section>
  <section class="lab-section lab-senses" aria-labelledby="lab-senses-title">
    <div class="lab-section-head"><h2 id="lab-senses-title">Touch and sound</h2><button type="button" class="pill" data-lab-sound aria-pressed="false">Sound off</button></div>
    <p>Haptics follow the device setting and fire at most once per ${living.HAPTIC_COOLDOWN_MS} ms; earcons are off until the reader turns them on, never louder than gain ${living.EARCON_PEAK_GAIN} and never longer than ${living.EARCON_MAX_MS} ms (C38). Every state still reads on screen with both off.</p>
    <h3>Haptics</h3><div class="lab-pills">${hapticButtons}</div>
    <h3>Earcons</h3><div class="lab-pills">${earconButtons}</div>
    <p class="lab-note" role="status" data-lab-sense-status></p>
    <div class="lab-table" tabindex="0" role="region" aria-label="Motif pairings"><table><thead><tr><th scope="col">Motif</th><th scope="col">Haptic</th><th scope="col">Earcon</th><th scope="col">When</th></tr></thead><tbody>${pairs}</tbody></table></div>
  </section>
  <section class="lab-section lab-forms" aria-labelledby="lab-forms-title">
    <div class="lab-section-head"><h2 id="lab-forms-title">Wrist to wall</h2><label class="lab-width"><span>Window width <output data-lab-width-out>1024 px</output></span><input type="range" min="160" max="${widest}" step="8" value="1024" data-lab-width></label></div>
    <ol class="lab-ruler" aria-hidden="true">${ruler}<li class="lab-ruler-mark" data-lab-ruler-mark style="--at:${(1024 / widest).toFixed(4)}"></li></ol>
    <div class="lab-table" tabindex="0" role="region" aria-label="Aliveness budgets"><table><thead><tr><th scope="col">Form factor</th><th scope="col">Width</th><th scope="col">Ambient</th><th scope="col">Blur</th><th scope="col">Particles</th><th scope="col">Parallax</th></tr></thead><tbody>${budgetRows}</tbody></table></div>
  </section>
  <script type="application/json" data-lab-data>${json({ presets: presetData, senses: senseData, forms: formData, engine: '/assets/engine/seed.js' })}</script>
</main>`;
  }

  return { labBody };
}
