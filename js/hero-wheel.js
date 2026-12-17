// ------------------------- Liike Hero Wheel (contact) -------------------------
// A large wheel of story photos that slowly turns through the right side of the hero.
// Positions, sizes and tilts of the 13 "slots" are taken 1:1 from the Figma prototype
// (Contact - 1500px, "Rotating circle – animatie", loop 19.5s): every card travels to the
// next slot, so after one loop each card is back where it started. Between two slots the
// card is interpolated around the wheel's centre (angle + radius), not in a straight line.
//
// Webflow structure:
//   section [data-hero-wheel]
//     div [data-hero-wheel-track]
//       div [data-hero-wheel-card] > img     (13x, images via component props)
//
// Geometry is in Figma pixels on a 1500px wide hero and scales with the section width,
// anchored to the right edge (on small screens with a minimum scale so the photos stay visible).
// ---------------------------------------------------------------------

const LOOP = 19.5; // seconds for one full turn (Figma)
const BASE_W = 403.822; // widest card in Figma; other sizes are a scale of this
const RATIO = 1.7483; // card height / width (9:16 stories)
const DESIGN_W = 1500;
const MIN_UNIT = 0.42; // min scale on narrow screens

// Figma slots: centre x/y in the 1500 x 809 hero frame, card width, tilt in degrees
const SLOTS = [
  { x: 1321.95, y: 1135.67, w: 403.822, r: -20.0 },
  { x: 1145.06, y: 434.68, w: 246.19, r: -9.81 },
  { x: 1302.69, y: -73.07, w: 178.601, r: 22.43 },
  { x: 1584.63, y: -375.58, w: 128.699, r: 44.64 },
  { x: 1897.03, y: -525.58, w: 114.354, r: 62.92 },
  { x: 2220.83, y: -586.05, w: 104.444, r: 86.9 },
  { x: 2535.58, y: -529.81, w: 124.64, r: 107.5 },
  { x: 2895.79, y: -379.36, w: 163.664, r: 117.3 },
  { x: 3222.14, y: -42.41, w: 218.723, r: 143.2 },
  { x: 3383.91, y: 460.72, w: 218.723, r: 169.66 },
  { x: 3296.47, y: 951.93, w: 218.723, r: 189.6 },
  { x: 2972.44, y: 1381.19, w: 276.15, r: 220.9 },
  { x: 2135.72, y: 1547.55, w: 372.659, r: 263.3 },
];

// Wheel centre = mean of the slots (they go all the way round), polar form per slot
const CX = SLOTS.reduce((s, p) => s + p.x, 0) / SLOTS.length;
const CY = SLOTS.reduce((s, p) => s + p.y, 0) / SLOTS.length;
const POLAR = (() => {
  let prev = null;
  return SLOTS.map((p) => {
    let a = Math.atan2(p.y - CY, p.x - CX);
    if (prev !== null) while (a < prev) a += Math.PI * 2; // keep turning one way
    prev = a;
    return { a, d: Math.hypot(p.x - CX, p.y - CY), w: p.w, r: p.r };
  });
})();
const lerp = (a, b, t) => a + (b - a) * t;

function slotAt(s) {
  const n = SLOTS.length;
  const i = Math.floor(s) % n;
  const j = (i + 1) % n;
  const t = s - Math.floor(s);
  const A = POLAR[i];
  const B = POLAR[j];
  const bA = j === 0 ? B.a + Math.PI * 2 * Math.ceil((A.a - B.a) / (Math.PI * 2) + 0.0001) : B.a;
  const bR = j === 0 ? B.r + 360 : B.r;
  const a = lerp(A.a, bA, t);
  const d = lerp(A.d, B.d, t);
  return { x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, w: lerp(A.w, B.w, t), r: lerp(A.r, bR, t) };
}

function initHeroWheel() {
  document.querySelectorAll('[data-hero-wheel]').forEach((root) => {
    if (root.hasAttribute('data-hero-wheel-initialized')) return;
    root.setAttribute('data-hero-wheel-initialized', '');
    const cards = [...root.querySelectorAll('[data-hero-wheel-card]')];
    if (!cards.length) return;

    const n = SLOTS.length;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let unit = 1;
    let width = 0;

    function measure() {
      width = root.clientWidth;
      unit = Math.max(width / DESIGN_W, MIN_UNIT);
      const w = BASE_W * unit;
      cards.forEach((el) => {
        el.style.width = `${w}px`;
        el.style.height = `${w * RATIO}px`;
      });
    }

    function render(time) {
      const step = (time / LOOP) * n;
      cards.forEach((el, i) => {
        const p = slotAt((((i % n) + step) % n + n) % n);
        const s = p.w / BASE_W;
        const x = width - (DESIGN_W - p.x) * unit - (BASE_W * unit) / 2;
        const y = p.y * unit - (BASE_W * RATIO * unit) / 2;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${p.r}deg) scale(${s})`;
        el.style.zIndex = String(Math.round(p.w));
      });
    }

    measure();
    render(0);
    root.setAttribute('data-hero-wheel-ready', '');
    if (reduceMotion) {
      window.addEventListener('resize', () => { measure(); render(0); });
      return;
    }

    // Only run while the hero is on screen
    let visible = true;
    let elapsed = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      if (visible) elapsed += Math.min(now - last, 100) / 1000;
      last = now;
      if (visible) render(elapsed);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(root);
    }
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measure, 150);
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeroWheel);
} else {
  initHeroWheel();
}
