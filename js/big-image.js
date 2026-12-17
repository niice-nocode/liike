// ------------------------- Section / Big Image: stickers -------------------------
// The two story stickers on the big photo pop in when the section scrolls into view.
// (A scroll drift was tried and removed: moving them over the blended grain layer made scrolling stutter.)
// Hover: the timeline/team momentum flick (js/momentum-parts.js). Entering either sticker pushes
// both, the small left one harder than the large right one, so they shift against each other.
// The big photo itself stays put (moving it over the grain layer is what stuttered before).
//
// Webflow structure:
//   section [data-big-image]
//     div [data-big-image-sticker="down"]  (small, left)
//     div [data-big-image-sticker="up"]    (large, right)
//
// The tilt comes from the Webflow class (transform: rotate); GSAP keeps it and only animates
// scale/opacity for the pop.

import { initMomentumParts } from './momentum-parts.js';

const BIG_IMAGE_HOVER_STRENGTH = { down: 1.4, up: 0.6 }; // left (small) / right (large) sticker

function initBigImageStickers() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-big-image]').forEach((section) => {
    if (section.hasAttribute('data-big-image-initialized')) return;
    section.setAttribute('data-big-image-initialized', '');
    const stickers = [...section.querySelectorAll('[data-big-image-sticker]')];
    if (!stickers.length || reduceMotion) return;

    const parts = stickers.map((el) => ({
      el,
      strength: BIG_IMAGE_HOVER_STRENGTH[el.getAttribute('data-big-image-sticker')] || 1
    }));
    initMomentumParts(section, stickers.map((trigger) => ({ trigger, parts })));

    // Pop in (left first, then right), like a sticker being slapped on
    const pop = gsap.timeline({ paused: true });
    stickers.forEach((el, i) => {
      pop.from(el, {
        scale: 0.4,
        rotation: el.getAttribute('data-big-image-sticker') === 'up' ? '+=14' : '-=14',
        autoAlpha: 0,
        duration: 0.7,
        ease: 'back.out(2.2)',
      }, i * 0.15);
    });
    ScrollTrigger.create({
      trigger: section,
      start: 'top 70%',
      once: true,
      onEnter: () => pop.play(),
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBigImageStickers);
} else {
  initBigImageStickers();
}
