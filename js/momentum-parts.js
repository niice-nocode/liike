// ------------------------- Momentum parts (shared hover) -------------------------
// The team-card hover (Osmo Momentum Based Hover, js/momentum-hover.js: same physics and
// multipliers) for groups of elements that move together but each with their own push, so they
// shift against each other. Used by the timeline posts and Section / Big Image.
// The parts may already carry GSAP/CSS transforms (scroll or pop-in animations), so the flick runs
// on the separate CSS `translate` / `rotate` properties and stacks on top without fighting them
// (a tilt set with the CSS `rotate` property in Webflow is kept: the flick is added to it).
//
// initMomentumParts(root, groups)
//   root:   element whose mousemove gives the pointer speed (the section)
//   groups: [{ trigger: Element, parts: [{ el: Element, strength: Number }] }]

const xyMultiplier = 30;
const rotationMultiplier = 20;
const inertiaResistance = 200;

export function initMomentumParts(root, groups) {
  if (typeof window.gsap === 'undefined' || typeof window.InertiaPlugin === 'undefined') return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(InertiaPlugin);

  const clampXY = gsap.utils.clamp(-1080, 1080);
  const clampRot = gsap.utils.clamp(-60, 60);

  let prevX = 0, prevY = 0, velX = 0, velY = 0, rafId = null;
  root.addEventListener('mousemove', (e) => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      velX = e.clientX - prevX;
      velY = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      rafId = null;
    });
  });

  groups.forEach(({ trigger, parts }) => {
    const list = parts.filter((p) => p.el).map((p) => ({ ...p, s: p.el.__momentum || (p.el.__momentum = { x: 0, y: 0, r: 0 }) }));
    if (!trigger || !list.length) return;

    trigger.addEventListener('mouseenter', (e) => {
      list.forEach(({ el, strength, s }) => {
        // Remember the resting state once (GSAP may have set rotate: none and moved the tilt into
        // transform; a Webflow class may tilt with the rotate property) and restore it exactly after
        if (!s.active) {
          s.restRotate = el.style.rotate;
          s.restTranslate = el.style.translate;
          s.baseRotate = parseFloat(getComputedStyle(el).rotate) || 0; // 'none' -> 0
          s.active = true;
        }
        const base = s.baseRotate;
        const { left, top, width, height } = el.getBoundingClientRect();
        const offsetX = e.clientX - (left + width / 2);
        const offsetY = e.clientY - (top + height / 2);
        const rawTorque = offsetX * velY - offsetY * velX;
        const angularForce = rawTorque / (Math.hypot(offsetX, offsetY) || 1);

        gsap.to(s, {
          inertia: {
            x: { velocity: clampXY(velX * xyMultiplier) * strength, end: 0 },
            y: { velocity: clampXY(velY * xyMultiplier) * strength, end: 0 },
            r: { velocity: clampRot(angularForce * rotationMultiplier) * strength, end: 0 },
            resistance: inertiaResistance
          },
          overwrite: true,
          onUpdate: () => {
            el.style.translate = s.x.toFixed(2) + 'px ' + s.y.toFixed(2) + 'px';
            el.style.rotate = (base + s.r).toFixed(2) + 'deg';
          },
          onComplete: () => { el.style.translate = s.restTranslate; el.style.rotate = s.restRotate; s.active = false; }
        });
      });
    });
  });
}
