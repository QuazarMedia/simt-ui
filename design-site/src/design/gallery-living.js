// The living layer's components (SIMT Design 2.5.0, plan 0003), drawn on the
// gallery's stage with the gallery's own painters.
//
// They live apart from gallery.js because they are one release's addition and
// the gallery is shared by every edition: an edition whose registry does not
// carry these ids never asks for them. Each drawing follows the gallery's rules:
// every colour is a published role, a state changes what is drawn and never the
// composition, and a state a shape cannot draw is left to the stage gutter.
//
// A translucent surface is drawn at the tint its material floor allows in every
// profile (C37), not at the lowest one, so the specimen text holds 4.5:1 over the
// coloured field it sits on in Daylight as well as in Deep Space.

// The states each living shape draws for itself. A gutter state listed here is
// not drawn again in the gutter, and a confirmation or an offline surface listed
// here takes the place of the gallery's generic mark.
export const LIVING_SELF_DRAWN = {
  glassPanel: ['hover'],
  commandDock: ['hover', 'pressed', 'focus', 'disabled', 'selected'],
  reorderableRow: ['hover', 'pressed', 'focus', 'pending', 'error', 'selected', 'stale'],
  liveCapsule: ['hover', 'pressed', 'focus', 'selected', 'stale'],
  completionMark: ['confirmed'],
  liveBadge: ['stale'],
  readoutTicker: ['stale'],
};

const TINT = '.86';

export function livingShapes(state, { paint, painted, round, label, fillTone, strokeTone }) {
  const small = (x, y, text, role = 'muted', anchor = 'start') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" ${paint('fill', role)} font-family="sans-serif" font-size="11">${text}</text>`;
  const ring = (x, y, w, h, r) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" ${paint('stroke', 'focus')} stroke-width="3" stroke-dasharray="6 5" ${round(r)}/>`;
  const staleChip = (x, y) =>
    `<rect x="${x}" y="${y}" width="44" height="16" ${painted({ fill: 'raised', stroke: 'line' })} ${round(6)}/><text x="${x + 22}" y="${y + 12}" text-anchor="middle" ${paint('fill', 'muted')} font-family="sans-serif" font-size="9">STALE</text>`;

  return {
    // The field shows through the glass: two blooms of the aurora's own hues sit
    // behind the panel, and hover runs the glint across it (glintSweep).
    glassPanel: () => `<circle cx="104" cy="62" r="38" ${paint('fill', 'cyan')} fill-opacity=".3"/>
      <circle cx="226" cy="128" r="44" ${paint('fill', 'violet')} fill-opacity=".28"/>
      <rect x="66" y="44" width="188" height="96" ${painted({ fill: 'raised', stroke: 'boundary' })} fill-opacity="${state === 'hover' ? '.92' : TINT}" ${round(16)}/>
      <path d="M82 44.75h156" ${paint('stroke', 'text')} stroke-opacity=".32" stroke-width="1.5" stroke-linecap="round"/>
      ${state === 'hover' ? `<path d="M176 44h22l-30 96h-22z" ${paint('fill', 'ember')} fill-opacity=".16"/>` : ''}
      ${label(86, 84, 'Ridge trail')}
      ${small(86, 104, '4.2 km · 1 h 10 min')}
      <circle cx="226" cy="76" r="7" fill="none" ${paint('stroke', 'accentText')} stroke-width="2"/>`,

    // Four items on a glass track. Hover leans the item under the pointer toward
    // it (magneticPull); pressed sinks it; selected marks the current item.
    commandDock: () => {
      const items = [96, 140, 184, 228];
      const leaning = state === 'hover' || state === 'pressed';
      const glyphs = items
        .map((cx, index) => {
          const active = index === 2 && leaning;
          const x = active && state === 'hover' ? cx + 3 : cx;
          const y = active && state === 'hover' ? 88 : 92;
          const r = active ? (state === 'hover' ? 18 : 14) : 16;
          const current = state === 'selected' && index === 0;
          // The pressed item sinks and takes the action colour, so contact reads
          // at a glance rather than as a two-pixel change in radius.
          const sunk = active && state === 'pressed';
          const stroke = state === 'disabled' ? 'muted' : current ? 'identity' : sunk ? 'action' : 'text';
          return `<circle cx="${x}" cy="${y}" r="${r}" ${painted({ fill: active ? 'highest' : 'raised', stroke })} ${active ? fillTone(state) : ''} ${state === 'disabled' ? strokeTone('disabled') : ''} stroke-width="${current || sunk ? 2.5 : 1.5}"/>
          <circle cx="${x}" cy="${y}" r="${sunk ? 5 : 4}" ${paint('fill', state === 'disabled' ? 'muted' : sunk ? 'action' : 'text')} ${state === 'disabled' ? fillTone('disabled') : ''}/>`;
        })
        .join('');
      return `<rect x="62" y="64" width="196" height="56" ${painted({ fill: 'raised', stroke: 'boundary' })} fill-opacity="${TINT}" ${round(28)}/>
      ${glyphs}
      ${state === 'selected' ? `<circle cx="96" cy="128" r="3" ${paint('fill', 'identity')}/>` : ''}
      ${state === 'hover' ? `${small(187, 56, 'Map', 'text', 'middle')}` : ''}
      ${state === 'focus' ? ring(118, 70, 44, 44, 22) : ''}
      ${small(62, 150, 'Command dock · illustrative')}`;
    },

    // Three rows; the middle one is the one held. Pressed lifts it off its slot
    // with a float shadow (dragLift) and leaves the slot outlined behind it.
    reorderableRow: () => {
      const row = (y, text, role = 'text', extra = '') =>
        `<rect x="60" y="${y}" width="200" height="36" ${painted({ fill: 'surface', stroke: 'line' })} ${round(8)} ${extra}/>
        <path d="M74 ${y + 13}h10M74 ${y + 18}h10M74 ${y + 23}h10" ${paint('stroke', 'muted')} stroke-width="1.5"/>
        ${label(96, y + 23, text, role)}`;
      const held = state === 'pressed';
      const middleRole = state === 'stale' ? 'faint' : 'text';
      const middleStroke = state === 'error' ? 'danger' : state === 'selected' ? 'identity' : 'line';
      const middle = held
        ? `<rect x="60" y="72" width="200" height="36" fill="none" ${paint('stroke', 'line')} stroke-dasharray="4 4" ${round(8)}/>
          <rect x="72" y="70" width="200" height="36" ${paint('fill', 'void')} fill-opacity=".3" ${round(8)}/>
          <rect x="66" y="62" width="200" height="36" ${painted({ fill: 'highest', stroke: 'boundary' })} ${round(8)}/>
          <path d="M80 75h10M80 80h10M80 85h10" ${paint('stroke', 'text')} stroke-width="1.5"/>
          ${label(102, 85, 'Ridge trail')}`
        : `<rect x="60" y="72" width="200" height="36" ${painted({ fill: 'surface', stroke: middleStroke })} ${round(8)} ${fillTone(state)} stroke-width="${state === 'error' || state === 'selected' ? 2 : 1}"/>
          <path d="M74 85h10M74 90h10M74 95h10" ${paint('stroke', state === 'hover' ? 'text' : 'muted')} stroke-width="1.5"/>
          ${label(96, 95, 'Ridge trail', middleRole)}
          ${state === 'selected' ? `<path d="M234 90l4 4 8-9" fill="none" ${paint('stroke', 'identity')} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
          ${state === 'pending' ? `<circle cx="240" cy="90" r="8" fill="none" ${paint('stroke', 'focus')} stroke-width="2" stroke-dasharray="4 3"/>` : ''}
          ${state === 'error' ? `<path d="M235 85l10 10M245 85l-10 10" ${paint('stroke', 'danger')} stroke-width="2"/>` : ''}
          ${state === 'stale' ? staleChip(204, 82) : ''}`;
      return `${row(28, 'Summit')}${middle}${row(116, 'Lake loop')}
      ${state === 'focus' ? ring(55, 67, 210, 46, 10) : ''}
      ${state === 'error' ? small(60, 170, 'Order not saved', 'danger') : ''}`;
    },

    // A phone's top edge with the capsule in it. Pressed expands the capsule into
    // its detail (capsuleMorph); the rest of the states sit on the compact form.
    liveCapsule: () => {
      const expanded = state === 'pressed';
      const role = state === 'stale' ? 'faint' : 'text';
      const capsule = expanded
        ? `<rect x="84" y="34" width="152" height="70" ${painted({ fill: 'highest', stroke: 'boundary' })} ${round(26)}/>
          <circle cx="106" cy="56" r="5" ${paint('fill', 'live')}/>
          ${label(118, 61, '12 min to summit')}
          <rect x="104" y="76" width="112" height="6" ${paint('fill', 'line')} ${round(3)}/>
          <rect x="104" y="76" width="70" height="6" ${paint('fill', 'live')} ${round(3)}/>
          ${small(104, 98, '3.1 km left')}`
        : `<rect x="104" y="34" width="112" height="30" ${painted({ fill: 'highest', stroke: state === 'selected' ? 'identity' : 'boundary' })} ${fillTone(state)} stroke-width="${state === 'selected' ? 2.5 : 1}" ${round(15)}/>
          <circle cx="122" cy="49" r="4" ${paint('fill', state === 'stale' ? 'faint' : 'live')}/>
          ${small(134, 53, '12 min', role)}
          <path d="M188 49a8 8 0 1 1 0.1 0" fill="none" ${paint('stroke', 'line')} stroke-width="3"/>
          <path d="M196 49a8 8 0 0 1 -12 7" fill="none" ${paint('stroke', state === 'stale' ? 'faint' : 'live')} stroke-width="3"/>`;
      return `<rect x="70" y="22" width="180" height="156" fill="none" ${paint('stroke', 'line')} stroke-width="2" ${round(28)}/>
      ${capsule}
      ${state === 'stale' ? staleChip(138, 74) : ''}
      ${state === 'focus' ? ring(98, 28, 124, 42, 21) : ''}
      ${expanded ? '' : small(160, 140, 'Live capsule · illustrative', 'muted', 'middle')}`;
    },

    // At rest the mark is an open ring; confirmed fills it with the check and the
    // sparks of successBloom's last frame.
    completionMark: () => {
      const done = state === 'confirmed';
      const sparks = done
        ? [0, 60, 120, 180, 240, 300]
            .map((deg) => {
              const a = (deg * Math.PI) / 180;
              const [x1, y1] = [160 + Math.cos(a) * 40, 80 + Math.sin(a) * 40];
              const [x2, y2] = [160 + Math.cos(a) * 50, 80 + Math.sin(a) * 50];
              return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" ${paint('stroke', 'success')} stroke-width="2.5" stroke-linecap="round"/>`;
            })
            .join('')
        : '';
      return `<circle cx="160" cy="80" r="30" ${painted({ fill: done ? 'success' : 'surface', stroke: done ? 'success' : 'line' })} fill-opacity="${done ? '.16' : '1'}" stroke-width="2.5" ${done ? '' : 'stroke-dasharray="5 5"'}/>
      ${done ? `<path d="M146 80l9 9 18-20" fill="none" ${paint('stroke', 'success')} stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      ${sparks}
      <text x="160" y="150" text-anchor="middle" ${paint('fill', done ? 'text' : 'muted')} font-family="sans-serif" font-size="13">${done ? 'Route saved' : 'Saving route'}</text>`;
    },

    // The live mark ripples while readings arrive (liveRipple); stale stops the
    // ripple and names the reading's age.
    liveBadge: () => {
      const stale = state === 'stale';
      return `<rect x="92" y="70" width="136" height="40" ${painted({ fill: 'surface', stroke: 'line' })} ${round(20)}/>
      ${stale ? '' : `<circle cx="116" cy="90" r="14" fill="none" ${paint('stroke', 'live')} stroke-opacity=".25" stroke-width="1.5"/><circle cx="116" cy="90" r="10" fill="none" ${paint('stroke', 'live')} stroke-opacity=".5" stroke-width="1.5"/>`}
      <circle cx="116" cy="90" r="5" ${paint('fill', stale ? 'faint' : 'live')}/>
      ${label(132, 95, stale ? 'Last' : 'Live', stale ? 'muted' : 'text')}
      ${small(176, 95, '09:41', stale ? 'faint' : 'muted')}
      ${stale ? staleChip(138, 122) : ''}`;
    },

    // Digit cells, so a changed digit rolls inside its own cell (numberRoll) and
    // its neighbours never move.
    readoutTicker: () => {
      const stale = state === 'stale';
      const digits = ['1', '2', '.', '4'];
      const cells = digits
        .map((digit, index) => {
          const x = 76 + index * 36;
          return digit === '.'
            ? `<circle cx="${x + 16}" cy="112" r="3" ${paint('fill', stale ? 'faint' : 'precision')}/>`
            : `<rect x="${x}" y="58" width="32" height="64" ${painted({ fill: 'surface', stroke: 'line' })} ${round(6)}/>
              <text x="${x + 16}" y="104" text-anchor="middle" ${paint('fill', stale ? 'faint' : 'precision')} font-family="sans-serif" font-size="36">${digit}</text>`;
        })
        .join('');
      return `${small(76, 48, 'Distance')}${cells}
      ${label(224, 116, 'km', stale ? 'faint' : 'muted')}
      ${stale ? staleChip(76, 134) : small(76, 146, 'Updated each second')}`;
    },
  };
}
