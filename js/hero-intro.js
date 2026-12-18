// ------------------------- Home hero intro (first visit) -------------------------
// Order (on the homepage, first visit per browser session; ?intro replays it):
//   1. the hero title rises line by line from below (each line clipped, like a text split per line)
//   2. the blue marker stripes swipe in behind the lines
//   (the visible hero parts are CSS animations in css/hero-intro.css, so they don't wait for the JS)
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
    if (window.gsap) gsap.ticker.lagSmoothing(500, 33);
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

  // Steps 1-3 (title rise, marker stripes, label + nav pop) are CSS animations in css/hero-intro.css
  // that start at the first paint. The photos and step 4 are lined up with them (pop at 1.59s).
  const title = hero.querySelector('.hero_title-text');
  let elapsed = 0;
  try {
    const anim = title && title.getAnimations().find((a) => a.animationName === 'liike-hero-rise');
    if (anim && anim.startTime != null) elapsed = (document.timeline.currentTime - anim.startTime) / 1000;
  } catch (e) {}
  const popAt = Math.max(0, 1.59 - elapsed);

  // Everything under the hero (logos panel 'live in de feed', then the rest of the page)
  const below = [];
  for (let el = hero.nextElementSibling; el; el = el.nextElementSibling) below.push(el);
  introBelow = below;
  gsap.set(below, { y: window.innerHeight });
  root.setAttribute('data-hero-intro-running', '');
  root.removeAttribute('data-hero-intro');

  // Keep GSAP in step with the CSS part on slow devices: no lag smoothing while the intro runs
  gsap.ticker.lagSmoothing(0);
  const tl = gsap.timeline({ delay: popAt, onComplete: () => { gsap.ticker.lagSmoothing(500, 33); done(); } });
  introTl = tl;
  // The intro takes ~3s; if it hasn't finished after 6s (timers still run when animation frames don't), force the end state
  setTimeout(() => { if (root.hasAttribute('data-hero-intro-running')) finishNow(); }, 6000);

  // 3. Photos start with the label/nav pop (label + nav themselves are CSS)
  tl.add(startPhotos, 0.05);
  // 4. Logos panel slides up (before the cookie banner, which waits for onComplete)
  // ScrollTriggers further down were measured while the page sat 100vh lower: re-measure once it's in place
  if (below.length) tl.to(below, {
    y: 0, duration: 0.9, ease: 'expo.out', clearProps: 'transform',
    onComplete: () => window.ScrollTrigger && ScrollTrigger.refresh()
  }, 0.61);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeroIntro);
} else {
  initHeroIntro();
}
