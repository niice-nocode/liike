// ------------------------- Liike Wheel Hero -------------------------
// Big wheel of story cards (The Social Way hero). Rebuilt from the Figma
// "Rotating circle" animation: 13 fixed slots on a circle; every 1.5s each
// card moves one slot further (clockwise) with its own size and tilt.
//
// Webflow structure:
// section[data-wheel-hero]
//   div[data-wheel]  (contains the component slot)
//     div[data-wheel-card] > img     (add as many as you like in the Designer)
//
// Fewer than 13 cards are repeated to fill the wheel. More than 13: the first
// 13 are used. Geometry is in Figma pixels (hero frame 1500 x 809).
// --------------------------------------------------------------------

const FRAME = { width: 1500, height: 809 };
const CENTER = { x: 2146, y: 151 }; // wheel centre inside the hero frame

// x, y = card centre relative to the wheel centre; w = card width; r = tilt (deg)
const SLOTS = [
  { x: -942.1, y: 568.7, w: 403.8, r: -19.97 },
  { x: -1118.9, y: -132.3, w: 246.2, r: -9.81 },
  { x: -961.3, y: -640.1, w: 178.6, r: 22.42 },
  { x: -679.4, y: -942.6, w: 128.7, r: 44.64 },
  { x: -367.0, y: -1092.6, w: 114.4, r: 62.91 },
  { x: -43.2, y: -1153.1, w: 104.4, r: 86.9 },
  { x: 271.6, y: -1096.8, w: 124.6, r: 107.5 },
  { x: 631.8, y: -946.4, w: 163.7, r: 117.34 },
  { x: 958.1, y: -609.4, w: 218.7, r: 143.17 },
  { x: 1119.9, y: -106.3, w: 218.7, r: 169.66 },
  { x: 1032.5, y: 384.9, w: 218.7, r: 189.56 },
  { x: 708.4, y: 814.2, w: 276.2, r: 220.9 },
  { x: -128.3, y: 980.6, w: 372.7, r: 263.28 },
];

// Smaller screens: keep the arc in view without covering the whole title
const LAYOUTS = [
  { max: 479, unit: (w, h) => h / FRAME.height * 0.42, cx: (w, u) => w + 420 * u, cy: 40 },
  { max: 991, unit: (w, h) => h / FRAME.height * 0.55, cx: (w, u) => w + 420 * u, cy: 80 },
];
const DEFAULT_LAYOUT = {
  unit: (w) => w / FRAME.width,
  cx: (w, u) => CENTER.x * u,
  cy: CENTER.y,
};

const STEP_INTERVAL = 1.5; // seconds per slot (Figma: 13 slots in 19.5s)
const MOVE_DURATION = 0.9; // seconds of movement inside each step

// Figma's position curve: smooth in-out with a small settle overshoot
const moveEase = (t) => {
  const base = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // power3.inOut
  if (t <= 0.45) return base;
  const u = (t - 0.45) / 0.55;
  return base + 0.025 * Math.sin(Math.PI * u) * (1 - u * 0.3);
};

function initWheelHero() {
  const root = document.querySelector('[data-wheel-hero]');
  if (!root) return;
  const wheel = root.querySelector('[data-wheel]');
  if (!wheel) return;

  let cards = [...wheel.querySelectorAll('[data-wheel-card]')];
  if (!cards.length || typeof window.gsap === 'undefined') return;

  // Fill all slots: repeat the cards the editor added
  const source = cards.slice();
  let i = 0;
  while (cards.length < SLOTS.length) {
    const clone = source[i % source.length].cloneNode(true);
    source[i % source.length].parentNode.appendChild(clone);
    cards.push(clone);
    i++;
  }
  cards.slice(SLOTS.length).forEach((el) => (el.style.display = 'none'));
  cards = cards.slice(0, SLOTS.length);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let unit = 1;
  let cx = 0;
  let cy = 0;
  let baseWidth = 160;
  const measure = () => {
    const w = root.offsetWidth;
    const h = root.offsetHeight;
    const layout = LAYOUTS.find((l) => window.innerWidth <= l.max) || DEFAULT_LAYOUT;
    unit = layout.unit(w, h);
    cx = layout.cx(w, unit);
    cy = layout.cy * unit;
    baseWidth = cards[0].offsetWidth || 160;
  };

  // Each card keeps its own running rotation so it always turns forward
  const state = cards.map((el, index) => ({ el, slot: index, rot: SLOTS[index].r }));

  const propsFor = (slot) => {
    const s = SLOTS[slot];
    return {
      x: cx + s.x * unit,
      y: cy + s.y * unit,
      scale: (s.w * unit) / baseWidth,
    };
  };

  const place = () => {
    state.forEach((c) => {
      gsap.set(c.el, { ...propsFor(c.slot), rotation: c.rot, xPercent: -50, yPercent: -50, zIndex: c.slot + 1 });
    });
  };

  measure();
  place();
  wheel.classList.add('is-ready');

  if (reduceMotion) {
    window.addEventListener('resize', () => { measure(); place(); });
    return;
  }

  const step = () => {
    state.forEach((c) => {
      const next = (c.slot + 1) % SLOTS.length;
      let delta = (SLOTS[next].r - SLOTS[c.slot].r) % 360;
      if (delta < -180) delta += 360;
      if (delta > 180) delta -= 360;
      c.rot += delta;
      c.slot = next;
      const p = propsFor(next);
      gsap.set(c.el, { zIndex: next + 1 });
      gsap.to(c.el, { x: p.x, y: p.y, duration: MOVE_DURATION, ease: moveEase, overwrite: 'auto' });
      gsap.to(c.el, { rotation: c.rot, scale: p.scale, duration: MOVE_DURATION, ease: 'power3.inOut' });
    });
  };

  const loop = gsap.timeline({ repeat: -1, paused: true });
  loop.call(step, null, STEP_INTERVAL);

  let inView = false;
  const update = () => (inView && !document.hidden ? loop.play() : loop.pause());

  if (window.ScrollTrigger) {
    ScrollTrigger.create({
      trigger: root,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => { inView = self.isActive; update(); },
    });
  } else {
    inView = true;
    update();
  }
  document.addEventListener('visibilitychange', update);

  let resizeTimer;
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { measure(); place(); }, 100);
  }).observe(root);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWheelHero);
} else {
  initWheelHero();
}
