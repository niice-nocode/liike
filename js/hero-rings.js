// ------------------------- Liike Hero Rings -------------------------
// Two elliptical photo rings (left + right of the hero title) that spin
// continuously in the same rotational direction, speed up while scrolling
// and enter with a fast intro spin. Easing/feel based on Osmo's 3D Image Carousel.
//
// Webflow structure:
// section[data-hero-rings]
//   div[data-hero-ring="left|right"]
//     div[data-hero-card][data-tilt="-10.14"] > img
//
// Requires GSAP + ScrollTrigger + Observer (loaded in site footer).
// Geometry is defined in Figma pixels (hero frame 1500 x 809) and scaled to
// the rendered hero height, so it follows the Osmo scaling system.
// ---------------------------------------------------------------------

const DESIGN = {
  height: 809,       // hero frame height in Figma
  cy: 420,           // vertical centre of both rings
  rx: 170,           // horizontal radius (depth of the ring)
  ry: 470,           // vertical radius (cards leave the frame top/bottom)
  leftCx: 235,       // centre of left ring, from the left edge
  rightCx: 225,      // centre of right ring, from the right edge
  minScale: 0.64,    // card scale at the back of the ring (103px)
  maxScale: 1,       // card scale at the front of the ring (160px)
};

// Smaller screens: rings hug the edges and shrink so the title stays free
const BREAKPOINTS = [
  { max: 479, leftCx: 20, rightCx: 20, rx: 70, minScale: 0.38, maxScale: 0.58 },
  { max: 767, leftCx: 40, rightCx: 40, rx: 90, minScale: 0.45, maxScale: 0.68 },
  { max: 991, leftCx: 70, rightCx: 70, rx: 95, minScale: 0.5, maxScale: 0.75 },
];
const geometryFor = (w) => ({ ...DESIGN, ...(BREAKPOINTS.find((b) => w <= b.max) || {}) });

const SPIN_DURATION = 40;   // seconds per full revolution at rest
const SCROLL_FACTOR = 0.004; // how much scroll velocity boosts the spin
const MAX_BOOST = 12;        // max extra timeScale while scrolling

function initHeroRings() {
  const root = document.querySelector('[data-hero-rings]');
  if (!root) return;

  const rings = [...root.querySelectorAll('[data-hero-ring]')].map((ring) => {
    const side = ring.getAttribute('data-hero-ring') === 'right' ? 'right' : 'left';
    const cards = [...ring.querySelectorAll('[data-hero-card]')].map((el, i, all) => ({
      el,
      tilt: parseFloat(el.getAttribute('data-tilt')) || 0,
      offset: (i / all.length) * Math.PI * 2,
      z: null,
    }));
    return { side, cards };
  });
  const allCards = rings.flatMap((r) => r.cards.map((c) => c.el));

  // Without GSAP (failed load) just show the cards in a static ring
  const hasGsap = typeof window.gsap !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let unit = 1;
  let width = 0;
  let geo = DESIGN;
  const measure = () => {
    unit = root.offsetHeight / DESIGN.height;
    width = root.offsetWidth;
    geo = geometryFor(window.innerWidth);
  };

  const state = { angle: 0 };

  const render = () => {
    const rx = geo.rx * unit;
    const ry = geo.ry * unit;
    const cy = geo.cy * unit;
    const range = geo.maxScale - geo.minScale;

    for (const ring of rings) {
      const isLeft = ring.side === 'left';
      const cx = isLeft ? geo.leftCx * unit : width - geo.rightCx * unit;
      // Right ring starts half a turn ahead so its front faces the title
      const phase = isLeft ? 0 : Math.PI;

      for (const card of ring.cards) {
        const a = state.angle + card.offset + phase;
        const cos = Math.cos(a);
        const x = cx + rx * cos;
        const y = cy + ry * Math.sin(a);
        // Front of the ring = the side facing the title
        const depth = isLeft ? cos : -cos;          // -1 back … 1 front
        const t = (depth + 1) / 2;                    // 0 back … 1 front
        const scale = geo.minScale + range * t;
        const z = Math.round(t * 100);

        card.el.style.transform =
          `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${card.tilt}deg) scale(${scale})`;
        if (card.z !== z) {
          card.el.style.zIndex = z;
          card.z = z;
        }
      }
    }
  };

  measure();
  render();

  if (!hasGsap || reduceMotion) {
    allCards.forEach((el) => (el.style.visibility = 'visible'));
    window.addEventListener('resize', () => { measure(); render(); });
    return;
  }

  gsap.registerPlugin(ScrollTrigger, Observer);

  // Constant spin: same rotational direction for both rings
  const spin = gsap.to(state, {
    angle: `+=${Math.PI * 2}`,
    duration: SPIN_DURATION,
    ease: 'none',
    repeat: -1,
    onUpdate: render,
  });

  // Intro: fast spin that settles (Osmo easing) + cards fade in at random
  gsap.set(allCards, { autoAlpha: 0 });
  // On the first homepage visit the hero intro (js/hero-intro.js) starts the photos as step 3
  const waitForIntro = document.documentElement.hasAttribute('data-hero-intro') && !window.__liikeHeroPhotos;
  const intro = gsap.timeline({ defaults: { ease: 'expo.inOut' }, paused: waitForIntro });
  intro
    .fromTo(spin, { timeScale: 15 }, { timeScale: 1, duration: 2 })
    .to(allCards, { autoAlpha: 1, duration: 0.6, ease: 'power2.out', stagger: { amount: 0.8, from: 'random' } }, '<');
  if (waitForIntro) {
    window.addEventListener('liike:hero-photos', () => intro.play(), { once: true });
    setTimeout(() => intro.paused() && intro.play(), 5000); // safety
  }

  // Speed up while scrolling, ease back to resting speed (Osmo behaviour)
  let boost = null;
  const observer = Observer.create({
    target: window,
    type: 'wheel,touch,scroll',
    onChangeY: (self) => {
      if (intro.isActive()) return;
      const v = 1 + gsap.utils.clamp(0, MAX_BOOST, Math.abs(self.velocityY) * SCROLL_FACTOR);
      spin.timeScale(v);
      boost && boost.kill();
      boost = gsap.to(spin, { timeScale: 1, duration: 1.2, ease: 'power2.out' });
    },
  });

  // Only animate while the hero is on screen (saves CPU/battery)
  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      if (self.isActive) {
        spin.resume();
        observer.enable();
      } else {
        spin.pause();
        observer.disable();
      }
    },
  });

  // Keep geometry in sync with the scaling system
  let resizeTimer;
  const ro = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { measure(); render(); }, 100);
  });
  ro.observe(root);
}

initHeroRings();
