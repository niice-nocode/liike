// ------------------------- Section / Big Image: stickers -------------------------
// The two story stickers on the big photo pop in when the section scrolls into view.
// (A scroll drift was tried and removed: moving them over the blended grain layer made scrolling stutter.)
//
// Webflow structure:
//   section [data-big-image]
//     div [data-big-image-sticker="down"]  (small, left)
//     div [data-big-image-sticker="up"]    (large, right)
//
// The tilt comes from the Webflow class (transform: rotate); GSAP keeps it and only animates
// scale/opacity for the pop.

function initBigImageStickers() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-big-image]').forEach((section) => {
    if (section.hasAttribute('data-big-image-initialized')) return;
    section.setAttribute('data-big-image-initialized', '');
    const stickers = [...section.querySelectorAll('[data-big-image-sticker]')];
    if (!stickers.length || reduceMotion) return;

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
