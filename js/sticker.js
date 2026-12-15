// ------------------------- Sticker -------------------------
// Liike: labels that pop onto the page like a sticker being slapped on, and tilt a bit on hover.
// Webflow structure:
//   div.sticker_component[data-sticker]        (absolute position + resting tilt via CSS "rotate")
//     div.sticker_inner                        (the white label; hover tilt in css/sticker.css)
// Optional: data-sticker-delay="0.2" (seconds) on the sticker.
// The pop uses GSAP transforms (scale/rotation) on top of the CSS "rotate", so the resting tilt
// from Webflow is kept. Requires GSAP + ScrollTrigger; without them the sticker is simply shown.

function initStickers() {
  const stickers = document.querySelectorAll('[data-sticker]');
  if (!stickers.length) return;

  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  stickers.forEach((sticker) => {
    if (sticker.hasAttribute('data-sticker-ready')) return;

    if (!hasGsap || reduceMotion) {
      sticker.setAttribute('data-sticker-ready', '');
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const delay = parseFloat(sticker.getAttribute('data-sticker-delay')) || 0;

    // Resting tilt from Webflow (CSS "rotate"). GSAP takes over rotation while animating,
    // so we animate towards that same angle and hand it back to CSS afterwards (no jump).
    const rest = parseFloat(getComputedStyle(sticker).rotate) || 0;

    // Start state: small, twisted and invisible
    gsap.set(sticker, { scale: 0.2, rotation: rest - 24, autoAlpha: 0, transformOrigin: '30% 60%' });
    sticker.setAttribute('data-sticker-ready', '');

    const tl = gsap.timeline({
      paused: true,
      delay,
      onComplete: () => gsap.set(sticker, { clearProps: 'transform,rotate,opacity,visibility' })
    });

    // Slap: shoots in slightly too big, then settles with a springy wobble
    tl.to(sticker, { autoAlpha: 1, duration: 0.12, ease: 'none' })
      .to(sticker, { scale: 1, rotation: rest, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 0);

    ScrollTrigger.create({
      trigger: sticker,
      start: 'top 85%',
      once: true,
      onEnter: () => tl.play()
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStickers);
} else {
  initStickers();
}
