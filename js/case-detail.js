// ------------------------- Case detail (Projecten template) -------------------------
// Liike custom script for the case detail page.
//
// 1. Case colour: the hero background is bound natively in Webflow to the CMS field
//    "Case achtergrondkleur". We read it once and expose it as --case-color on <body>,
//    so other sections (topic cards) can derive their colours from it.
// 2. Hero cards swap places in a loop: center -> left -> (behind) -> right -> center.
//    Positions live in css/case-detail.css ([data-case-slot]); JS only changes the slot.
//    Loop pauses while the hero is out of view and is off for reduced motion.

const STEP_MS = 2000;   // time between swaps
const BACK_MS = 450;    // time the card spends passing behind the middle card

function initCaseColor() {
  const hero = document.querySelector('[data-case-hero]');
  if (!hero) return;
  const color = getComputedStyle(hero).backgroundColor;
  if (color) document.body.style.setProperty('--case-color', color);
}

function initHeroSwap() {
  const wrap = document.querySelector('[data-case-hero-stories]');
  if (!wrap || wrap.hasAttribute('data-case-swap-init')) return;
  wrap.setAttribute('data-case-swap-init', '');

  const cards = {
    left: wrap.querySelector('[data-cases-story="left"]'),
    center: wrap.querySelector('[data-cases-story="center"]'),
    right: wrap.querySelector('[data-cases-story="right"]')
  };
  if (!cards.left || !cards.center || !cards.right) return;

  // Start in the static layout
  Object.entries(cards).forEach(([slot, el]) => el.setAttribute('data-case-slot', slot));

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let timer = null;
  let visible = false;

  const step = () => {
    const all = [...wrap.querySelectorAll('[data-case-slot]')];
    const bySlot = (s) => all.find((el) => el.getAttribute('data-case-slot') === s);
    const c = bySlot('center');
    const l = bySlot('left');
    const r = bySlot('right');
    if (!c || !l || !r) return;

    c.setAttribute('data-case-slot', 'left');
    r.setAttribute('data-case-slot', 'center');
    // Left card passes behind the middle card on its way to the right
    l.setAttribute('data-case-slot', 'back');
    setTimeout(() => l.setAttribute('data-case-slot', 'right'), BACK_MS);
  };

  const start = () => { if (!timer) timer = setInterval(step, STEP_MS); };
  const stop = () => { clearInterval(timer); timer = null; };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible && !document.hidden ? start() : stop();
  }).observe(wrap);

  document.addEventListener('visibilitychange', () => {
    document.hidden || !visible ? stop() : start();
  });
}

function initCaseDetail() {
  initCaseColor();
  initHeroSwap();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCaseDetail);
} else {
  initCaseDetail();
}
