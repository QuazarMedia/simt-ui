export default {
  id: 'web-ui',
  title: 'Web UI playground',
  description:
    'Framework-agnostic controls and motion primitives from the published @simt-dev/web-ui package source, running locally with no network or storage dependency.',
  features: ['theme', 'motion', 'reveal', 'ambient', 'header', 'sections', 'pointer', 'performance', 'select', 'components'],
  stylesheets: ['./select.css', './components.css'],
  usage: `import {
  detectPerformance,
  initMotion,
  initComponents,
  initPointerScene,
  initLocaleSelect,
  initTheme,
  observeReveals,
  pauseOffscreen,
  trackHeader,
  trackSections,
} from '@simt-dev/web-ui';
import '@simt-dev/web-ui/styles.css';
import '@simt-dev/web-ui/tokens.css'; // skip it where SIMT Design tokens are loaded
import '@simt-dev/web-ui/select.css';
import '@simt-dev/web-ui/components.css';

detectPerformance();
initTheme(document.querySelector('[data-theme-toggle]'));
initMotion(document.querySelector('[data-motion-toggle]'));
initLocaleSelect(document.querySelector('[data-locale-select]'));
initComponents();
observeReveals(document.querySelectorAll('[data-reveal]'));
pauseOffscreen(document.querySelectorAll('[data-ambient]'));
trackHeader(document.querySelector('[data-header]'));
trackSections(document.querySelectorAll('[data-nav-link]'));
initPointerScene({ area: document.querySelector('[data-pointer-area]') });`,
  components: [
    {
      id: 'actions',
      title: 'Actions and icon buttons',
      description:
        'Primary, ghost, outline, halo and size variants use the package stylesheet directly. Icon controls keep an accessible name and a 44px target.',
      source: ['src/styles.css'],
      contracts: ['.button', '.button--primary', '.button--ghost', '.button--outline', '.icon-button'],
      usage: `<button class="button button--primary" type="button">Launch orbit</button>
<button class="icon-button" type="button" aria-label="Favorite">
  <svg aria-hidden="true" viewBox="0 0 24 24">…</svg>
</button>`,
      markup: `<section class="preview-section" id="actions" data-preview-component="actions" aria-labelledby="actions-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">01 / CONTROLS</p>
    <h2 id="actions-title">Actions with a clear next step.</h2>
    <p>Every control below is styled by <code>src/styles.css</code>. The demo buttons only update the local status line.</p>
  </header>
  <div class="preview-actions">
    <button class="button button--primary" type="button" data-preview-action="Primary action selected">Launch orbit <svg class="icon icon--flip" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>
    <button class="button button--ghost" type="button" data-preview-action="Ghost action selected">Inspect signal</button>
    <button class="button button--outline" type="button" data-preview-action="Outline action selected">Save view</button>
    <button class="button button--ghost button--halo" type="button" data-preview-action="Halo action selected">Hold orbit</button>
  </div>
  <div class="preview-action-row">
    <button class="button button--ghost button--small" type="button" data-preview-action="Small action selected">Small</button>
    <button class="button button--ghost button--large" type="button" data-preview-action="Large action selected">Large</button>
    <button class="button button--ghost" type="button" disabled>Unavailable</button>
    <span class="preview-icon-row" aria-label="Icon button examples">
      <button class="icon-button" type="button" aria-label="Favorite" aria-pressed="true" data-preview-action="Favorite selected"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m12 20-8-8a5 5 0 0 1 8-6 5 5 0 0 1 8 6z"/></svg></button>
      <button class="icon-button" type="button" aria-label="Share" data-preview-action="Share selected"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-4M9 14l6 4"/></svg></button>
      <button class="icon-button" type="button" aria-label="Settings" data-preview-action="Settings selected"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-1-4l2-2-2-2-2 2a7 7 0 0 0-8 0l-2-2-2 2 2 2a7 7 0 0 0-1 4 7 7 0 0 0 1 4l-2 2 2 2 2-2a7 7 0 0 0 8 0l2 2 2-2-2-2a7 7 0 0 0 1-4Z"/></svg></button>
    </span>
  </div>
  <p class="preview-feedback" role="status" aria-live="polite" data-preview-feedback>Choose an action to inspect its local response.</p>
</section>`,
    },
    {
      id: 'select',
      title: 'Select and multi-select',
      description:
        'Choose one option or several from a list of any length. One call draws either over a native select, so labels, forms, reset and validation keep working. Several choices form their own constellation in the field.',
      source: ['src/select.mjs', 'src/select-model.mjs', 'src/select.css'],
      contracts: ['select', 'select[multiple]', 'initSelect', 'renderSelect', 'syncSelect', 'data-placeholder', 'data-max', 'data-search', 'data-visible', 'data-display="inline"', 'data-size="compact"', 'data-description'],
      usage: `<label for="style">Map style</label>
<select id="style" name="style">
  <option data-description="Contours and trails">Topographic</option>
  <option>Satellite</option>
</select>

<label for="places">Places</label>
<select id="places" name="places" multiple data-placeholder="Search places">
  <option data-description="Marked and maintained">Trails</option>
  <option selected>Peaks</option>
</select>

<script type="module">
  import { initSelect } from '@simt-dev/web-ui';
  document.querySelectorAll('select').forEach((select) => initSelect(select));
</script>`,
      markup: `<section class="preview-section" id="select" data-preview-component="select" aria-labelledby="select-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">02 / CHOICES</p>
    <h2 id="select-title">One star, or a constellation.</h2>
    <p>Each option keeps its own star. Choose one and it leads the field; choose several and they join. Type to filter, or use the arrow keys, Enter and Backspace.</p>
  </header>
  <div class="preview-form-grid">
    <div class="preview-field">
      <label for="demo-style">Map style</label>
      <select id="demo-style" name="style" data-simt-select>
        <option value="topo" data-description="Contours and trails">Topographic</option>
        <option value="satellite" data-description="Photographs from above">Satellite</option>
        <option value="nautical" data-description="Depths and buoys">Nautical</option>
        <option value="night" data-description="Not available offline" disabled>Night</option>
      </select>
    </div>
    <div class="preview-field">
      <label for="demo-region">Region</label>
      <select id="demo-region" name="region" data-simt-select data-search="true">
        <option value="" disabled hidden selected>Search regions</option>
        <optgroup label="Alps"><option>Bernese Oberland</option><option>Dolomites</option><option>Écrins</option><option>Mont Blanc</option></optgroup>
        <optgroup label="Nordic"><option>Jotunheimen</option><option>Lofoten</option><option>Sarek</option></optgroup>
      </select>
    </div>
    <div class="preview-field">
      <label for="demo-places">What should the map show?</label>
      <select id="demo-places" name="places" multiple data-simt-select data-placeholder="Search places">
        <optgroup label="On foot">
          <option value="trails" data-description="Marked and maintained" selected>Trails</option>
          <option value="peaks" data-description="Above 1,500 m" selected>Peaks</option>
          <option value="ridges">Ridges</option>
        </optgroup>
        <optgroup label="Water">
          <option value="lakes" data-description="Swimming allowed" selected>Lakes</option>
          <option value="springs" data-description="Drinkable">Springs</option>
          <option value="waterfalls">Waterfalls</option>
        </optgroup>
        <optgroup label="Shelter">
          <option value="huts" data-description="Open tonight">Huts</option>
          <option value="campsites">Campsites</option>
          <option value="bivouacs" data-description="Closed for the season" disabled>Bivouacs</option>
        </optgroup>
      </select>
    </div>
    <div class="preview-field">
      <label for="demo-days">Pick up to three days</label>
      <select id="demo-days" name="days" multiple data-simt-select data-max="3" data-placeholder="Choose days" aria-describedby="demo-days-hint">
        <option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option selected>Friday</option><option>Saturday</option><option>Sunday</option>
      </select>
      <p id="demo-days-hint">Short lists open without a keyboard on a phone.</p>
    </div>
    <div class="preview-field preview-field--wide">
      <label for="demo-alerts">Always open, for a settings page or a filter column</label>
      <select id="demo-alerts" name="alerts" multiple data-simt-select data-display="inline" data-placeholder="No alerts">
        <option value="weather" data-description="Storms and strong wind on your route" selected>Weather</option>
        <option value="closures" data-description="Trails and huts that close" selected>Closures</option>
        <option value="friends" data-description="When someone you follow starts a trip">Friends</option>
      </select>
    </div>
  </div>
</section>`,
    },
    {
      id: 'controls',
      title: 'Controls and their states',
      description:
        'The specification’s action in every state, with chips, a segmented control, switches and a clearable field. initComponents wires them all from their markup.',
      source: ['src/components/layers.css', 'src/components/action.css', 'src/components/icon-action.css', 'src/components/chip.css', 'src/components/segmented.css', 'src/components/switch.css', 'src/components/field.css', 'src/components/components.mjs', 'src/components/readings.mjs'],
      contracts: ['.simt-action', '.simt-action--primary', '.simt-action--danger', '.simt-icon-action', '.simt-chip', '.simt-segmented', '.simt-switch', '.simt-field', 'simt:change', 'initComponents', 'runAction'],
      usage: `<button type="button" class="simt-action simt-action--primary" id="save">
  <span class="simt-sheen" aria-hidden="true"></span>
  <span class="simt-label">Save route</span>
  <span class="simt-orbit" aria-hidden="true"></span>
</button>

<fieldset class="simt-segmented">
  <legend class="simt-sr">Units</legend>
  <span class="simt-thumb" aria-hidden="true"></span>
  <label><input type="radio" name="units" checked>Metric</label>
  <label><input type="radio" name="units">Imperial</label>
</fieldset>

<script type="module">
  import { initComponents, runAction } from '@simt-dev/web-ui';
  initComponents();
  const save = document.querySelector('#save');
  save.addEventListener('click', () =>
    runAction(save, () => fetch('/save'), { confirmed: 'Saved', failed: 'Not saved · Retry' }));
</script>`,
      markup: `<section class="preview-section" id="controls" data-preview-component="controls" aria-labelledby="controls-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">03 / STATES</p>
    <h2 id="controls-title">A control that answers for itself.</h2>
    <p>Press Send, then Fail: the button waits, then says what happened in its own words. Nothing here needs a script of your own.</p>
  </header>
  <div class="preview-form-grid">
    <div class="preview-cell preview-cell--wide"><div class="preview-row"><button type="button" class="simt-action simt-action--primary" data-demo="send"><span class="simt-sheen" aria-hidden="true"></span><span class="simt-label">Send report</span><span class="simt-orbit" aria-hidden="true"></span></button><button type="button" class="simt-action simt-action--secondary" data-demo="fail"><span class="simt-label">Try and fail</span><span class="simt-orbit" aria-hidden="true"></span></button><button type="button" class="simt-action simt-action--danger" data-demo="delete"><span class="simt-label">Delete route</span><span class="simt-orbit" aria-hidden="true"></span></button><button type="button" class="simt-action simt-action--secondary" disabled><span class="simt-label">Unavailable</span><span class="simt-orbit" aria-hidden="true"></span></button></div></div>
    <div class="preview-cell"><div class="preview-row" role="group" aria-label="Show on the map"><button type="button" class="simt-chip" aria-pressed="true"><span class="simt-chip-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>Trails</button><button type="button" class="simt-chip" aria-pressed="false"><span class="simt-chip-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>Peaks</button><button type="button" class="simt-chip" aria-pressed="false"><span class="simt-chip-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>Lakes</button><button type="button" class="simt-icon-action" aria-label="Save to favourites" aria-pressed="false"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg></button></div></div>
    <div class="preview-cell"><fieldset class="simt-segmented"><legend class="simt-sr">Units</legend><span class="simt-thumb" aria-hidden="true"></span><label><input type="radio" name="demo-units" checked>Metric</label><label><input type="radio" name="demo-units">Imperial</label><label><input type="radio" name="demo-units">Nautical</label></fieldset></div>
    <div class="preview-cell"><div class="preview-stack"><label class="simt-switch"><input type="checkbox" role="switch" checked><span class="simt-switch-track" aria-hidden="true"><span class="simt-switch-fill"></span><span class="simt-thumb"></span></span><span>Offline maps</span><span class="simt-switch-state" aria-hidden="true"><span data-off>Off</span><span data-on>On</span></span></label><label class="simt-switch"><input type="checkbox" role="switch"><span class="simt-switch-track" aria-hidden="true"><span class="simt-switch-fill"></span><span class="simt-thumb"></span></span><span>Share my location</span><span class="simt-switch-state" aria-hidden="true"><span data-off>Off</span><span data-on>On</span></span></label><label class="simt-switch"><input type="checkbox" role="switch" disabled><span class="simt-switch-track" aria-hidden="true"><span class="simt-switch-fill"></span><span class="simt-thumb"></span></span><span>Night mode</span><span class="simt-switch-state" aria-hidden="true"><span data-off>Off</span><span data-on>On</span></span></label></div></div>
    <div class="preview-cell"><div class="simt-field"><label for="demo-destination">Destination</label><div class="simt-field-box"><svg class="simt-glyph simt-field-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 11a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0zM16 16l4.5 4.5"/></svg><input class="simt-input" id="demo-destination" type="text" placeholder="Search places" value="Ridge hut" aria-describedby="demo-destination-hint"><button type="button" class="simt-clear" aria-label="Clear destination"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></div><p class="simt-hint" id="demo-destination-hint">A place, a peak or a hut.</p></div></div>
  </div>
</section>`,
    },
    {
      id: 'records',
      title: 'Records, tabs and disclosure',
      description:
        'Rows that a pointer lights, rows a grip reorders by pointer or arrow keys, a tab strip and native disclosure.',
      source: ['src/components/row.css', 'src/components/tabs.css', 'src/components/disclosure.css', 'src/components/palette.css', 'src/components/components.mjs'],
      contracts: ['.simt-list', '.simt-row', '.simt-row--reorder', '.simt-grip', '.simt-tablist', '.simt-tabpanel', '.simt-disclosure', 'simt:reorder', 'selectTab'],
      usage: `<ul class="simt-list" aria-label="Stops, in order">
  <li class="simt-row simt-row--reorder">
    <button type="button" class="simt-grip" aria-label="Move Ridge trail; use the arrow keys">…</button>
    <span class="simt-avatar" aria-hidden="true">RT</span>
    <span class="simt-row-main"><strong>Ridge trail</strong><span>4.2 km</span></span>
    <span class="simt-row-reading">1 h 10</span>
  </li>
</ul>

<script type="module">
  document.querySelector('.simt-list').addEventListener('simt:reorder', ({ detail }) => {
    console.log(detail.item, detail.from, detail.to);
  });
</script>`,
      markup: `<section class="preview-section" id="records" data-preview-component="records" aria-labelledby="records-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">04 / RECORDS</p>
    <h2 id="records-title">Lists that hold their line.</h2>
    <p>Drag a grip, or focus one and press an arrow key. Tabs follow the reading direction.</p>
  </header>
  <div class="preview-form-grid">
    <div class="preview-cell"><ul class="simt-list" aria-label="Saved routes"><li><a class="simt-row" href="#records"><span class="simt-lantern" aria-hidden="true"></span><span class="simt-avatar" aria-hidden="true">RT</span><span class="simt-row-main"><strong>Ridge trail</strong><span>4.2 km · saved yesterday</span></span><span class="simt-row-reading">1 h 10</span><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a></li><li><a class="simt-row" href="#records"><span class="simt-lantern" aria-hidden="true"></span><span class="simt-avatar" aria-hidden="true">LK</span><span class="simt-row-main"><strong>Lake circuit</strong><span>7.8 km · saved Monday</span></span><span class="simt-row-reading">2 h 05</span><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a></li></ul></div>
    <div class="preview-cell"><ul class="simt-list" aria-label="Stops, in order"><li class="simt-row simt-row--reorder"><span class="simt-lantern" aria-hidden="true"></span><button type="button" class="simt-grip" aria-label="Move Summit hut; use the arrow keys"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></button><span class="simt-avatar" aria-hidden="true">SH</span><span class="simt-row-main"><strong>Summit hut</strong><span>First stop</span></span><span class="simt-row-reading">55 min</span></li><li class="simt-row simt-row--reorder"><span class="simt-lantern" aria-hidden="true"></span><button type="button" class="simt-grip" aria-label="Move Halfway spring; use the arrow keys"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></button><span class="simt-avatar" aria-hidden="true">SP</span><span class="simt-row-main"><strong>Halfway spring</strong><span>Drinkable</span></span><span class="simt-row-reading">25 min</span></li><li class="simt-row simt-row--reorder"><span class="simt-lantern" aria-hidden="true"></span><button type="button" class="simt-grip" aria-label="Move Viewpoint; use the arrow keys"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></button><span class="simt-avatar" aria-hidden="true">VW</span><span class="simt-row-main"><strong>Viewpoint</strong><span>Open ground</span></span><span class="simt-row-reading">40 min</span></li></ul></div>
    <div class="preview-cell"><div><div class="simt-tablist" role="tablist" aria-label="Route details"><button type="button" role="tab" id="demo-tab-0" aria-controls="demo-panel-0" aria-selected="true">Overview</button><button type="button" role="tab" id="demo-tab-1" aria-controls="demo-panel-1" aria-selected="false" tabindex="-1">Elevation</button><button type="button" role="tab" id="demo-tab-2" aria-controls="demo-panel-2" aria-selected="false" tabindex="-1">Weather</button><span class="simt-thumb" aria-hidden="true"></span></div><div class="simt-tabpanel" role="tabpanel" id="demo-panel-0" aria-labelledby="demo-tab-0" tabindex="0">Climbs 640 m over 4.2 km, with water halfway.</div><div class="simt-tabpanel" role="tabpanel" id="demo-panel-1" aria-labelledby="demo-tab-1" tabindex="0" hidden>The last kilometre is the steepest, at 18%.</div><div class="simt-tabpanel" role="tabpanel" id="demo-panel-2" aria-labelledby="demo-tab-2" tabindex="0" hidden>Clear until 16:00, then wind on the ridge.</div></div></div>
    <div class="preview-cell preview-stack"><details class="simt-disclosure"><summary>Does the route work offline?<span class="simt-disclosure-glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></summary><div class="simt-disclosure-panel"><p>Yes. A saved route keeps its map, stops and last forecast.</p></div></details><details class="simt-disclosure"><summary>Can I share it?<span class="simt-disclosure-glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></summary><div class="simt-disclosure-panel"><p>Send a link, and the other person opens it without an account.</p></div></details></div>
  </div>
</section>`,
    },
    {
      id: 'feedback',
      title: 'Dialogs, toasts and notices',
      description:
        'Native dialogs and sheets opened from markup, a confirmation that resolves to yes or no, toasts with Undo, and the notices that stay in the page.',
      source: ['src/components/notice.css', 'src/components/dialog.css', 'src/components/empty.css', 'src/components/overlays.mjs', 'src/components/components.mjs'],
      contracts: ['dialog.simt-dialog', 'dialog.simt-sheet', 'dialog.simt-palette', '.simt-banner', '.simt-empty', 'data-simt-open', 'data-simt-close', 'confirmAction', 'showToast', 'initCommandPalette'],
      usage: `<button type="button" class="simt-action simt-action--secondary" data-simt-open="options">Route options</button>
<dialog class="simt-sheet" id="options" aria-labelledby="options-title">
  <h2 id="options-title">Route options</h2>
  <div class="simt-dialog-actions">
    <button type="button" class="simt-action simt-action--secondary" data-simt-close>Close</button>
  </div>
</dialog>

<script type="module">
  import { confirmAction, showToast } from '@simt-dev/web-ui';
  if (await confirmAction({ title: 'Delete Ridge trail?', body: 'It leaves every device.', confirm: 'Delete route' }))
    showToast({ message: 'Route deleted', tone: 'confirmed', action: { label: 'Undo', run: restore } });
</script>`,
      markup: `<section class="preview-section" id="feedback" data-preview-component="feedback" aria-labelledby="feedback-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">05 / FEEDBACK</p>
    <h2 id="feedback-title">Said where it happened.</h2>
    <p>Open each one. Escape, Close and the page behind all lead back to where you were.</p>
  </header>
  <div class="preview-form-grid">
    <div class="preview-cell preview-cell--wide"><div class="preview-row"><button type="button" class="simt-action simt-action--danger" data-demo="delete"><span class="simt-label">Ask first</span><span class="simt-orbit" aria-hidden="true"></span></button><button type="button" class="simt-action simt-action--secondary" data-simt-open="demo-sheet"><span class="simt-label">Route options</span><span class="simt-orbit" aria-hidden="true"></span></button><button type="button" class="simt-action simt-action--secondary" data-demo="toast"><span class="simt-label">Save with Undo</span><span class="simt-orbit" aria-hidden="true"></span></button><button type="button" class="simt-action simt-action--secondary" data-simt-open="demo-palette"><span class="simt-label">Search commands</span><span class="simt-orbit" aria-hidden="true"></span></button></div><dialog class="simt-sheet" id="demo-sheet" aria-labelledby="demo-sheet-title"><h3 id="demo-sheet-title">Route options</h3><p>Download, share or rename this route.</p><div class="simt-dialog-actions"><button type="button" class="simt-action simt-action--secondary" data-simt-close><span class="simt-label">Close</span><span class="simt-orbit" aria-hidden="true"></span></button><button type="button" class="simt-action simt-action--primary" data-simt-close data-demo="toast"><span class="simt-sheen" aria-hidden="true"></span><span class="simt-label">Download</span><span class="simt-orbit" aria-hidden="true"></span></button></div></dialog><dialog class="simt-palette simt-material--frost" id="demo-palette" aria-label="Commands"><div class="simt-field-box"><svg class="simt-glyph simt-field-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 11a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0zM16 16l4.5 4.5"/></svg><input class="simt-input" type="text" role="combobox" aria-expanded="true" aria-controls="demo-commands" aria-autocomplete="list" aria-label="Search commands" placeholder="Search commands"><kbd>Esc</kbd></div><ul role="listbox" id="demo-commands" aria-label="Commands"><li role="option" aria-selected="false"><a href="#controls" tabindex="-1">Go to controls</a></li><li role="option" aria-selected="false"><a href="#records" tabindex="-1">Go to records</a></li><li role="option" aria-selected="false"><a href="#instruments" tabindex="-1">Go to instruments</a></li><li role="option" aria-selected="false"><a href="#select" tabindex="-1">Go to selects</a></li></ul><p class="simt-hint" data-empty hidden>Nothing matches.</p></dialog></div>
    <div class="preview-cell"><div class="simt-banner" role="status"><span class="simt-note-icon" aria-hidden="true"><svg class="simt-status" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3zM12 10v4M12 17.2v.3"/></svg></span><span class="simt-note-text"><strong>Wind warning on the ridge</strong><span>Gusts of 60 km/h after 16:00.</span></span><button type="button" class="simt-action simt-action--secondary"><span class="simt-label">View</span><span class="simt-orbit" aria-hidden="true"></span></button></div></div>
    <div class="preview-cell"><div class="simt-empty"><span class="simt-empty-orbit" aria-hidden="true"></span><h3>No saved routes yet</h3><p>Save a route and it waits here, ready offline.</p><button type="button" class="simt-action simt-action--secondary"><span class="simt-label">Plan a route</span><span class="simt-orbit" aria-hidden="true"></span></button></div></div>
  </div>
</section>`,
    },
    {
      id: 'surfaces',
      title: 'Glass, cards and the dock',
      description:
        'A feature card and a glass panel that carry the lantern, the live capsule and the command dock.',
      source: ['src/components/material.css', 'src/components/card.css', 'src/components/glass.css', 'src/components/capsule.css', 'src/components/dock.css', 'src/components/components.mjs'],
      contracts: ['.simt-card', '.simt-glass', '.simt-capsule', '.simt-dock', '.simt-lantern', '.simt-material--glass', '.simt-scene'],
      usage: `<article class="simt-card">
  <span class="simt-lantern" aria-hidden="true"></span>
  <p class="simt-eyebrow">Craft</p>
  <h3 class="simt-card-title"><a class="simt-card-link" href="/craft">Light that follows you</a></h3>
  <p class="simt-card-body">The whole card is one link.</p>
</article>`,
      markup: `<section class="preview-section" id="surfaces" data-preview-component="surfaces" aria-labelledby="surfaces-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">06 / LIGHT</p>
    <h2 id="surfaces-title">Surfaces that notice you.</h2>
    <p>Move a fine pointer across them. Touch, Reduced and Lite keep the same content, still.</p>
  </header>
  <div class="preview-form-grid">
    <div class="preview-cell"><article class="simt-card"><span class="simt-lantern" aria-hidden="true"></span><p class="simt-eyebrow">Craft</p><h3 class="simt-card-title"><a class="simt-card-link" href="#surfaces">Light that follows you</a></h3><p class="simt-card-body">A lantern tracks a fine pointer and the rim catches it.</p><span class="simt-card-more">Read more<svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></article></div>
    <div class="preview-cell"><div class="simt-scene preview-scene"><div class="simt-glass simt-material--glass"><span class="simt-lantern" aria-hidden="true"></span><span class="simt-sheen" aria-hidden="true"></span><p class="simt-eyebrow">Next waypoint</p><p class="simt-glass-reading">1.8<small>km</small></p><p class="simt-card-body">Ridge hut, 24 min at this pace</p></div></div></div>
    <div class="preview-cell"><div class="simt-scene preview-scene"><button type="button" class="simt-capsule simt-material--glass" aria-expanded="false" aria-controls="demo-capsule"><span class="simt-live-dot" aria-hidden="true"></span><span><strong>Navigating to Ridge hut</strong>1.8 km · 24 min</span><span class="simt-capsule-progress" aria-hidden="true"></span></button><p class="simt-card-body" id="demo-capsule" hidden>Next: left at the spring, in 300 m.</p></div></div>
    <div class="preview-cell"><div class="simt-scene preview-scene"><nav class="simt-dock simt-material--glass" aria-label="Demo sections"><span class="simt-thumb" aria-hidden="true"></span><button type="button" aria-current="page"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/></svg>Home</button><button type="button"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6zM9 4v14M15 6v14"/></svg>Map</button><button type="button"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>Saved</button><button type="button"><svg class="simt-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 100-8 4 4 0 000 8M4.5 20c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/></svg>You</button></nav></div></div>
  </div>
</section>`,
    },
    {
      id: 'instruments',
      title: 'Instruments and readings',
      description:
        'A bearing dial over a native range, the context spine, the horizon ribbon, a rolling readout, the live badge and the completion mark.',
      source: ['src/components/spine.css', 'src/components/ribbon.css', 'src/components/bearing.css', 'src/components/bearing.mjs', 'src/components/readings.mjs', 'src/components/badge.css', 'src/components/ticker.css', 'src/components/complete.css', 'src/components/reading.css'],
      contracts: ['input[data-simt-bearing]', 'data-target', '.simt-spine', 'aria-current="step"', '.simt-ribbon', '--progress', '.simt-ticker', '.simt-badge', '.simt-complete', 'initBearing', 'renderBearing', 'setProgress', 'renderTicker', 'updateTicker', 'pulseBadge', 'completeMark'],
      usage: `<label for="heading">Heading</label>
<input id="heading" type="range" min="0" max="359" value="42" data-target="78" data-simt-bearing>

<nav class="simt-spine" aria-label="Plan a trip">
  <ol>
    <li><span class="simt-spine-step"><span class="simt-spine-mark" aria-hidden="true"></span><span class="simt-spine-label">Idea</span></span></li>
    <li aria-current="step">…</li>
  </ol>
</nav>

<script type="module">
  import { setProgress, updateTicker } from '@simt-dev/web-ui';
  setProgress(document.querySelector('.simt-ribbon'), 0.62, '1.8 of 2.9 km');
  updateTicker(document.querySelector('.simt-ticker'), 2431, '2431 metres');
</script>`,
      markup: `<section class="preview-section" id="instruments" data-preview-component="instruments" aria-labelledby="instruments-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">07 / INSTRUMENTS</p>
    <h2 id="instruments-title">Readings you can steer by.</h2>
    <p>Turn the dial by its rim or with the arrow keys. Press New reading to move everything that measures.</p>
  </header>
  <div class="preview-form-grid">
    <div class="preview-cell"><div class="preview-stack"><label for="demo-heading">Heading to Ridge hut</label><input id="demo-heading" type="range" min="0" max="359" value="42" data-target="78" data-simt-bearing></div></div>
    <div class="preview-cell"><div class="preview-stack"><p class="simt-ticker"><span class="simt-sr" role="status">2418 metres</span><span class="simt-digits" aria-hidden="true" data-value="2418"></span><small aria-hidden="true">m</small></p><div class="simt-ribbon" data-demo-ribbon><p class="simt-ribbon-title" id="demo-ribbon-title">To Ridge hut</p><p class="simt-ribbon-elapsed">1.8 of 2.9 km</p><div class="simt-ribbon-track" role="progressbar" aria-labelledby="demo-ribbon-title" aria-valuemin="0" aria-valuemax="100" aria-valuenow="62"><span class="simt-ribbon-line"></span><span class="simt-ribbon-sun"></span></div></div><p><span class="simt-badge"><span class="simt-live-dot" aria-hidden="true"></span>Live<time>updated now</time></span></p><p class="simt-complete"><span class="simt-complete-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="simt-complete-text">On the way</span></p><button type="button" class="simt-action simt-action--secondary" data-demo="reading"><span class="simt-label">New reading</span><span class="simt-orbit" aria-hidden="true"></span></button></div></div>
    <div class="preview-cell preview-cell--wide"><nav class="simt-spine" aria-label="Plan a trip"><ol><li><button type="button" class="simt-spine-step" data-demo="step"><span class="simt-spine-mark" aria-hidden="true"></span><span class="simt-spine-label">Idea</span></button></li><li aria-current="step"><button type="button" class="simt-spine-step" data-demo="step"><span class="simt-spine-mark" aria-hidden="true"></span><span class="simt-spine-label">Moment</span></button></li><li><button type="button" class="simt-spine-step" data-demo="step"><span class="simt-spine-mark" aria-hidden="true"></span><span class="simt-spine-label">Place</span></button></li><li><button type="button" class="simt-spine-step" data-demo="step"><span class="simt-spine-mark" aria-hidden="true"></span><span class="simt-spine-label">Review</span></button></li></ol></nav></div>
  </div>
</section>`,
    },
    {
      id: 'marquee',
      title: 'Ambient marquee',
      description:
        'The duplicated track loops only in full motion, pauses on hover and stops whenever its ambient container is offscreen.',
      source: ['src/styles.css', 'src/observers.mjs'],
      contracts: ['.marquee', '.marquee__rail', '.marquee__track--clone', '[data-ambient]'],
      usage: `<div class="marquee" data-ambient>
  <div class="marquee__viewport">
    <div class="marquee__rail">
      <ul class="marquee__track">…</ul>
      <ul class="marquee__track marquee__track--clone" aria-hidden="true">…</ul>
    </div>
  </div>
</div>`,
      markup: `<section class="preview-section preview-section--flush" id="marquee" data-preview-component="marquee" data-ambient aria-labelledby="marquee-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">08 / AMBIENT</p>
    <h2 id="marquee-title">A signal that knows when to rest.</h2>
    <p>Hover to pause. Switch motion to Reduced to return to the static list.</p>
  </header>
  <div class="marquee">
    <p class="marquee__title" id="marquee-list-title">One shared motion contract</p>
    <div class="marquee__viewport" aria-labelledby="marquee-list-title">
      <div class="marquee__rail">
        <ul class="marquee__track" role="list">
          <li class="marquee__item" role="listitem">Reveal</li>
          <li class="marquee__item" role="listitem">Ambient</li>
          <li class="marquee__item" role="listitem">Pointer</li>
          <li class="marquee__item" role="listitem">Performance</li>
          <li class="marquee__item" role="listitem">Preference</li>
        </ul>
        <ul class="marquee__track marquee__track--clone" aria-hidden="true">
          <li class="marquee__item">Reveal</li>
          <li class="marquee__item">Ambient</li>
          <li class="marquee__item">Pointer</li>
          <li class="marquee__item">Performance</li>
          <li class="marquee__item">Preference</li>
        </ul>
      </div>
    </div>
  </div>
</section>`,
    },
    {
      id: 'reveal',
      title: 'Staggered reveals',
      description:
        'IntersectionObserver adds the revealed state once. Reduced motion keeps every card visible without a transition.',
      source: ['src/styles.css', 'src/observers.mjs'],
      contracts: ['[data-reveal]', '.is-revealed', '.stagger'],
      usage: `<div class="stagger">
  <article data-reveal>…</article>
  <article data-reveal>…</article>
  <article data-reveal>…</article>
</div>`,
      markup: `<section class="preview-section" id="reveal" data-preview-component="reveal" aria-labelledby="reveal-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">09 / REVEAL</p>
    <h2 id="reveal-title">Entrance motion with a final state.</h2>
    <p>Scroll the cards into view. The shared observer never hides content in Reduced mode.</p>
  </header>
  <div class="preview-card-grid stagger">
    <article class="preview-card" data-reveal><span>01</span><h3>Observe</h3><p>Reveal only when the element enters the viewport.</p></article>
    <article class="preview-card" data-reveal><span>02</span><h3>Resolve</h3><p>Add the final class once and stop observing the target.</p></article>
    <article class="preview-card" data-reveal><span>03</span><h3>Respect</h3><p>Keep the same content readable when motion is reduced.</p></article>
  </div>
  <div class="preview-ambient" data-ambient aria-hidden="true"><span></span><span></span><span></span></div>
</section>`,
    },
    {
      id: 'faq',
      title: 'Native animated accordions',
      description:
        'Semantic details and summary cards animate their disclosure height where supported. Reduced motion, Lite mode and unsupported browsers keep native instant disclosure.',
      source: ['src/styles.css'],
      contracts: ['.faq__grid', '.faq__heading', '.faq__list', '.faq-item', '.faq-item__icon', '.faq-item__a'],
      usage: `<section class="faq" aria-labelledby="faq-title">
  <div class="container faq__grid">
    <header class="faq__heading"><h2 id="faq-title">Questions</h2></header>
    <div class="faq__list">
      <details class="faq-item">
        <summary><span class="faq-item__q">Question</span><span class="faq-item__icon" aria-hidden="true">+</span></summary>
        <div class="faq-item__a"><p>Answer</p></div>
      </details>
    </div>
  </div>
</section>`,
      markup: `<section class="preview-section preview-section--flush" id="faq" data-preview-component="faq" aria-labelledby="faq-title">
  <div class="container faq__grid">
    <header class="preview-section-heading faq__heading" data-reveal>
      <p class="preview-kicker">10 / QUESTIONS</p>
      <h2 id="faq-title">Open only what you need.</h2>
      <p>Use Tab and Enter or Space. Native disclosure still works without JavaScript.</p>
    </header>
    <div class="faq__list stagger">
      <details class="faq-item" data-reveal>
        <summary><span class="faq-item__q">Is accordion behavior scripted?</span><span class="faq-item__icon" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></summary>
        <div class="faq-item__a"><p>No. The browser owns keyboard operation, focus and the open state.</p></div>
      </details>
      <details class="faq-item" data-reveal>
        <summary><span class="faq-item__q">What changes in Reduced or Lite mode?</span><span class="faq-item__icon" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></summary>
        <div class="faq-item__a"><p>Transitions stop. Questions and answers remain immediately available.</p></div>
      </details>
      <details class="faq-item" data-reveal>
        <summary><span class="faq-item__q">What if height animation is unsupported?</span><span class="faq-item__icon" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></summary>
        <div class="faq-item__a"><p>The native details element opens and closes without an animation.</p></div>
      </details>
    </div>
  </div>
</section>`,
    },
    {
      id: 'pointer',
      title: 'Pointer scene',
      description:
        'A fine pointer moves the lantern and tilt variables through requestAnimationFrame. Touch, Reduced and Lite modes stay still.',
      source: ['src/pointer.mjs', 'src/styles.css'],
      contracts: ['[data-pointer-area]', '--lx', '--ly', '--tilt-x', '--tilt-y', '.is-lit'],
      usage: `initPointerScene({
  area: document.querySelector('[data-pointer-area]'),
  bounds: document.querySelector('[data-pointer-area]'),
  spotlight: document.querySelector('[data-pointer-spotlight]'),
  tilt: document.querySelector('[data-pointer-tilt]'),
});`,
      markup: `<section class="preview-section" id="pointer" data-preview-component="pointer" aria-labelledby="pointer-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">11 / POINTER</p>
    <h2 id="pointer-title">Depth that follows attention.</h2>
    <p>Move a fine pointer across the stage. The effect is decorative and never required to understand the content.</p>
  </header>
  <div class="preview-pointer-stage" data-pointer-area>
    <div class="preview-pointer-spotlight" data-pointer-spotlight aria-hidden="true"></div>
    <div class="preview-pointer-tilt" data-pointer-tilt>
      <p class="preview-kicker">LIVE SCENE</p>
      <h3>Lantern / horizon</h3>
      <p>Pointer coordinates become local CSS variables. No pointer data leaves this document.</p>
      <span class="preview-pointer-mark" aria-hidden="true">◎</span>
    </div>
  </div>
</section>`,
    },
    {
      id: 'runtime',
      title: 'Preference and performance state',
      description:
        'The runtime reports the active theme, motion and performance tier. Save-data, low-memory, low-core and slow-frame probes can select Lite automatically.',
      source: ['src/preferences.mjs', 'src/navigation.mjs', 'src/performance.mjs', 'src/observers.mjs'],
      contracts: ['[data-theme-toggle]', '[data-motion-toggle]', '[data-locale-select]', '[data-perf="lite"]', '[data-header]', '[data-nav-link]'],
      usage: `detectPerformance();
initTheme(document.querySelector('[data-theme-toggle]'));
initMotion(document.querySelector('[data-motion-toggle]'));
initLocaleSelect(document.querySelector('[data-locale-select]'));
trackHeader(document.querySelector('[data-header]'));
trackSections(document.querySelectorAll('[data-nav-link]'));`,
      markup: `<section class="preview-section" id="runtime" data-preview-component="runtime" aria-labelledby="runtime-title">
  <header class="preview-section-heading">
    <p class="preview-kicker">12 / RUNTIME</p>
    <h2 id="runtime-title">Visible state, not hidden policy.</h2>
    <p>The header controls call the real package functions. This playground does not persist the choices.</p>
  </header>
  <dl class="preview-runtime">
    <div><dt>Theme</dt><dd data-runtime-theme>System</dd></div>
    <div><dt>Motion</dt><dd data-runtime-motion>System</dd></div>
    <div><dt>Performance</dt><dd data-runtime-performance>Auto</dd></div>
    <div><dt>Storage</dt><dd>Not used</dd></div>
  </dl>
</section>`,
    },
  ],
};
