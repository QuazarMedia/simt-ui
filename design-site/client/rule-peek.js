// A citation's peek (E02). Pointing at or focusing a link to a rule on this page
// shows that rule's ID, level, title and first sentence beside the link, so a
// reader can decide whether to follow it without leaving their place. The link
// works without this: it is an ordinary anchor.
//
// The peek is content shown on hover or focus, so it keeps WCAG 1.4.13: Escape
// dismisses it, the pointer can move onto it without it closing, and it stays
// until the pointer or focus leaves. A touch tap follows the link instead.
const SHOW_MS = 300;
const HIDE_MS = 200;
const GAP = 8;

const firstSentence = (text) => {
  const sentence = text.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? text;
  return sentence.length > 220 ? `${sentence.slice(0, 219).trimEnd()}…` : sentence;
};

export function peek(content) {
  const box = document.createElement('div');
  box.className = 'rule-peek';
  box.id = 'rule-peek';
  box.setAttribute('role', 'tooltip');
  box.hidden = true;
  const head = document.createElement('p');
  const id = document.createElement('b');
  const level = document.createElement('span');
  const title = document.createElement('strong');
  const body = document.createElement('p');
  head.append(id, level);
  box.append(head, title, body);
  document.body.append(box);

  let link = null;
  let timer = 0;
  const cited = (node) => {
    const a = node?.closest?.('.rule-body a[href^="#"]');
    const rule = a && document.getElementById(a.hash.slice(1));
    return rule?.matches('.rule, .tombstone') ? [a, rule] : null;
  };
  const place = () => {
    const r = link.getBoundingClientRect();
    const left = Math.min(Math.max(GAP, r.left), innerWidth - box.offsetWidth - GAP);
    const below = r.bottom + GAP + box.offsetHeight <= innerHeight;
    box.style.left = `${left}px`;
    box.style.top = `${below ? r.bottom + GAP : r.top - box.offsetHeight - GAP}px`;
  };
  const hide = () => {
    clearTimeout(timer);
    box.hidden = true;
    link?.removeAttribute('aria-describedby');
    link = null;
  };
  const show = ([a, rule]) => {
    hide();
    id.textContent = rule.id.toUpperCase();
    level.textContent = rule.querySelector('.rule-marker b')?.textContent ?? '';
    title.textContent = rule.querySelector('h3')?.textContent ?? '';
    body.textContent = firstSentence(rule.querySelector('.rule-body > p')?.textContent ?? '');
    link = a;
    box.hidden = false;
    place();
    a.setAttribute('aria-describedby', box.id);
  };
  const later = (action, ms) => {
    clearTimeout(timer);
    timer = setTimeout(action, ms);
  };

  content.addEventListener('pointerover', (event) => {
    const found = event.pointerType !== 'touch' && cited(event.target);
    if (found && found[0] !== link) later(() => show(found), SHOW_MS);
    else if (found) clearTimeout(timer);
  });
  content.addEventListener('pointerout', (event) => {
    const found = cited(event.target);
    if (found && !found[0].contains(event.relatedTarget) && !box.contains(event.relatedTarget)) later(hide, HIDE_MS);
  });
  box.addEventListener('pointerenter', () => clearTimeout(timer));
  box.addEventListener('pointerleave', () => later(hide, HIDE_MS));
  content.addEventListener('focusin', (event) => {
    const found = cited(event.target);
    if (found) show(found);
  });
  content.addEventListener('focusout', (event) => {
    if (event.target === link) hide();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && link) hide();
  });
  addEventListener('scroll', () => link && place(), { passive: true });
}
