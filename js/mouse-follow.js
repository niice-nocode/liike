// ------------------------- Mouse follow -------------------------
// Liike: an element drifts and tilts a little towards the mouse (e.g. the 👀 above "Meer socials").
// Webflow: add [data-mouse-follow] to the element. Its resting tilt (CSS rotate or transform)
// is read once and kept: the mouse tilt is added on top of it.
// Options (attributes on the element):
//   data-mouse-follow-distance="28"  max movement in px (default 28)
//   data-mouse-follow-rotate="10"    max extra tilt in degrees (default 10)
// Only on devices with a real mouse, only while the element is in view, off for reduced motion.

function initMouseFollow() {
  const items = [...document.querySelectorAll('[data-mouse-follow]')];
  if (!items.length || typeof window.gsap === 'undefined') return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const states = items.map((el) => ({
    el,
    base: gsap.getProperty(el, 'rotation') || 0,
    visible: false,
    distance: parseFloat(el.getAttribute('data-mouse-follow-distance')) || 28,
    rotate: parseFloat(el.getAttribute('data-mouse-follow-rotate')) || 10,
    toX: gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3.out' }),
    toY: gsap.quickTo(el, 'y', { duration: 0.8, ease: 'power3.out' }),
    toR: gsap.quickTo(el, 'rotation', { duration: 1, ease: 'power3.out' })
  }));

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const state = states.find((s) => s.el === entry.target);
      if (state) state.visible = entry.isIntersecting;
    });
  });
  states.forEach((s) => observer.observe(s.el));

  let frame = null;
  let mouse = null;

  const update = () => {
    frame = null;
    if (!mouse) return;
    states.forEach((s) => {
      if (!s.visible) return;
      const r = s.el.getBoundingClientRect();
      // Direction from the element to the mouse, scaled by the screen size (-1 .. 1)
      const dx = Math.max(-1, Math.min(1, (mouse.x - (r.left + r.width / 2)) / (window.innerWidth / 2)));
      const dy = Math.max(-1, Math.min(1, (mouse.y - (r.top + r.height / 2)) / (window.innerHeight / 2)));
      s.toX(dx * s.distance);
      s.toY(dy * s.distance);
      s.toR(s.base + dx * s.rotate);
    });
  };

  window.addEventListener('mousemove', (e) => {
    mouse = { x: e.clientX, y: e.clientY };
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });

  // Back to rest when the mouse leaves the window
  document.documentElement.addEventListener('mouseleave', () => {
    mouse = null;
    states.forEach((s) => { s.toX(0); s.toY(0); s.toR(s.base); });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMouseFollow);
} else {
  initMouseFollow();
}
