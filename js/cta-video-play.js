// ------------------------- CTA Video: play button -------------------------
// The "binge-watching" button (Figma 5509-348) inside the growing CTA video.
// Mouse: it pops up at the cursor when you enter the video, follows the cursor and pops away
// when you leave. Touch: it sits in the middle of the video and pops in when the video scrolls
// into view. Clicking anywhere on the video opens the Vimeo lightbox (js/vimeo-lightbox.js).
// No Vimeo link in the component (prop "Vimeo link") = no button and no player.
//
// Webflow structure (Section / CTA Video):
//   .cta-video_media [data-cta-video-media][data-vimeo-lightbox-control="open"][data-vimeo-lightbox-id]
//     .cta-video_play [data-cta-video-play]

function initCtaVideoPlay() {
  if (typeof window.gsap === 'undefined') return;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-cta-video-media]').forEach((media) => {
    const btn = media.querySelector('[data-cta-video-play]');
    if (!btn) return;
    if (!/\d{6,}/.test(media.getAttribute('data-vimeo-lightbox-id') || '')) {
      btn.remove();
      return;
    }
    media.setAttribute('data-cta-video-player', '');

    const popIn = () => gsap.to(btn, { scale: 1, autoAlpha: 1, duration: reduceMotion ? 0 : 0.5, ease: 'back.out(2.2)', overwrite: 'auto' });
    const popOut = () => gsap.to(btn, { scale: 0, autoAlpha: 0, duration: reduceMotion ? 0 : 0.25, ease: 'power2.in', overwrite: 'auto' });

    if (!fine) {
      // Touch: fixed in the middle
      gsap.set(btn, { left: '50%', top: '50%', xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });
      if (typeof window.ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.create({ trigger: media, start: 'top 80%', once: true, onEnter: popIn });
      } else {
        popIn();
      }
      return;
    }

    // Mouse: follow the cursor
    gsap.set(btn, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });
    const toX = gsap.quickTo(btn, 'x', { duration: 0.45, ease: 'power3.out' });
    const toY = gsap.quickTo(btn, 'y', { duration: 0.45, ease: 'power3.out' });
    const local = (e) => {
      const r = media.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    media.addEventListener('pointerenter', (e) => {
      const p = local(e);
      gsap.set(btn, { x: p.x, y: p.y }); // start right at the cursor, then pop
      toX(p.x); toY(p.y);
      popIn();
    });
    media.addEventListener('pointermove', (e) => {
      const p = local(e);
      toX(p.x); toY(p.y);
    });
    media.addEventListener('pointerleave', popOut);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCtaVideoPlay);
} else {
  initCtaVideoPlay();
}
