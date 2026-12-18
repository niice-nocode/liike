// ------------------------- Home hero intro (first visit) -------------------------
// Order (on the homepage, first visit per browser session; ?intro replays it):
//   1. the hero title rises line by line from below (each line clipped, like a text split per line)
//   2. the blue marker stripes swipe in behind the lines
//   3. the label pops on, the nav pops in and the photo rings start (their own intro in js/hero-rings.js)
//   4. the light logos panel under the hero ('live in de feed' + logos, and the page below it) slides up
// The inline head script sets html[data-hero-intro] before first paint; css/hero-intro.css keeps
// the parts hidden until this runs. hero-rings.js waits for the 'liike:hero-photos' event.
// Skipped with prefers-reduced-motion (the head script doesn't set the attribute then).

const SEEN_KEY = 'liike-hero-intro-seen';

function startPhotos() {
  window.__liikeHeroPhotos = true;
  window.dispatchEvent(new Event('liike:hero-photos'));
}

function done() {
  document.documentElement.removeAttribute('data-hero-intro');
  document.documentElement.removeAttribute('data-hero-intro-running');
  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
}

function initHeroIntro() {
  try { runHeroIntro(); } catch (e) { finishNow(); }
}

// Safety net: whatever happens (an error, a browser that pauses or prerenders the page), the
// page never stays hidden. Jumps the intro to its end state and clears everything it set.
let introTl = null;
let introBelow = [];
function finishNow() {
  try {
    if (introTl) introTl.progress(1);
    if (window.gsap && introBelow.length) gsap.set(introBelow, { clearProps: 'transform' });
  } catch (e) {}
  if (!window.__liikeHeroPhotos) startPhotos();
  done();
  try { window.ScrollTrigger && ScrollTrigger.refresh(); } catch (e) {}
}

function runHeroIntro() {
  const root = document.documentElement;
  if (!root.hasAttribute('data-hero-intro')) return;
  const hero = document.querySelector('.section_hero');
  if (!hero || typeof window.gsap === 'undefined') { startPhotos(); done(); return; }

  const lines = [...hero.querySelectorAll('.hero_title-line')];
  const texts = lines.map((l) => l.querySelector('.hero_title-text')).filter(Boolean);
  const stripes = lines.map((l) => l.querySelector('.hero_title-bg')).filter(Boolean);
  const label = hero.querySelector('.tag_component');
  const nav = ['.navigation_logo-link', '.navigation_menu', '.navigation_dm', '.navigation_mobile-header']
    .map((s) => document.querySelector(s))
    .filter((el) => el && getComputedStyle(el).display !== 'none');

  // Start states (then make visible; the CSS only hid them until now)
  gsap.set(lines, { overflow: 'clip' });
  gsap.set(texts, { yPercent: 110, opacity: 1 });
  gsap.set(stripes, {
    scaleX: 0,
    opacity: 1,
    transformOrigin: (i) => (i % 2 ? '100% 50%' : '0% 50%') // alternate: left, right, left
  });
  if (label) gsap.set(label, { scale: 0.3, rotation: -14, opacity: 0 });
  gsap.set(nav, { y: -24, scale: 0.7, opacity: 0 });
  // Everything under the hero (logos panel 'live in de feed', then the rest of the page)
  const below = [];
  for (let el = hero.nextElementSibling; el; el = el.nextElementSibling) below.push(el);
  introBelow = below;
  gsap.set(below, { y: window.innerHeight });
  // Text that sits on a light stripe (line 3: blue text) starts white so it reads on the dark
  // hero, and takes its own colour when its stripe swipes in
  const textColors = texts.map((el) => getComputedStyle(el).color);
  gsap.set(texts, { color: '#ffffff' });
  root.setAttribute('data-hero-intro-running', '');
  root.removeAttribute('data-hero-intro');

  const tl = gsap.timeline({ delay: 0.15, onComplete: () => { gsap.set(texts, { clearProps: 'color' }); done(); } });
  introTl = tl;
  // The intro takes ~3s; if it hasn't finished after 6s (timers still run when animation frames don't), force the end state
  setTimeout(() => { if (root.hasAttribute('data-hero-intro-running')) finishNow(); }, 6000);

  // 1. Text rises per line
  tl.to(texts, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.12 })
    .set(lines, { clearProps: 'overflow' })
    // 2. Marker stripes swipe in behind the text
    .to(stripes, { scaleX: 1, duration: 0.55, ease: 'power3.inOut', stagger: 0.1 }, '-=0.35')
    .to(texts, { color: (i) => textColors[i], duration: 0.3, ease: 'none', stagger: 0.1 }, '<0.25')
    // 3. Label pops, nav pops in, photos start
    .to(label, { scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: 'back.out(2.5)' }, '-=0.1')
    .to(nav, { y: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(2.2)', stagger: 0.08 }, '<0.05')
    .add(startPhotos, '<');
  // 4. Logos panel slides up (before the cookie banner, which waits for onComplete)
  // ScrollTriggers further down were measured while the page sat 100vh lower: re-measure once it's in place
  if (below.length) tl.to(below, {
    y: 0, duration: 0.9, ease: 'expo.out', clearProps: 'transform',
    onComplete: () => window.ScrollTrigger && ScrollTrigger.refresh()
  }, '-=0.2');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeroIntro);
} else {
  initHeroIntro();
}
