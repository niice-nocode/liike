// ------------------------- Section / Big Image: stickers -------------------------
// The two story stickers on the big photo pop in when the section scrolls into view.
// (A scroll drift was tried and removed: moving them over the blended grain layer made scrolling stutter.)
// Hover: the team momentum flick (js/momentum-parts.js), per sticker: only the sticker you enter
// moves. The big photo itself stays put (moving it over the grain layer is what stuttered before).
//
// Webflow structure:
//   section [data-big-image]
//     div [data-big-image-sticker="down"]  (small, left)
//     div [data-big-image-sticker="up"]    (large, right)
//
// The tilt comes from the Webflow class (transform: rotate); GSAP keeps it and only animates
// scale/opacity for the pop.

import { initMomentumParts } from './momentum-parts.js';

const BIG_IMAGE_HOVER_STRENGTH = 1; // same push as the team cards

function initBigImageStickers() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-big-image]').forEach((section) => {
    if (section.hasAttribute('data-big-image-initialized')) return;
    section.setAttribute('data-big-image-initialized', '');
    const stickers = [...section.querySelectorAll('[data-big-image-sticker]')];
    if (!stickers.length || reduceMotion) return;

    initMomentumParts(section, stickers.map((el) => ({
      trigger: el,
      parts: [{ el, strength: BIG_IMAGE_HOVER_STRENGTH }]
    })));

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
