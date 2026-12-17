// ------------------------- Timeline (community) -------------------------
// Liike: posts scroll up over a sticky photo like a real feed. Native scroll moves them up
// from the bottom; GSAP adds a little life on top:
//   - the story settles into its tilt and lifts slightly faster than the page (scrubbed)
//   - the message bubble pops in once its story is well into view
//   - hover: the same momentum flick as the team cards (Osmo Momentum Based Hover, js/momentum-hover.js),
//     but story and message each get their own push so they shift against each other
// Webflow structure:
//   section[data-timeline]
//     .timeline_list > [data-timeline-item] (Card / Timeline Post, in the slot)
//       [data-timeline-story]   [data-timeline-message]
// Lanes (right / left / centre-right) are set here per order; positions live in css/timeline.css.

function initTimeline() {
  const sections = document.querySelectorAll('[data-timeline]');
  if (!sections.length) return;

  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  sections.forEach((section) => {
    const items = section.querySelectorAll('[data-timeline-item]');
    items.forEach((item, i) => item.setAttribute('data-timeline-lane', String(i % 3)));

    if (!hasGsap || reduceMotion) return;
    gsap.registerPlugin(ScrollTrigger);

    initTimelineHover(section, items);

    items.forEach((item) => {
      const story = item.querySelector('[data-timeline-story]');
      const message = item.querySelector('[data-timeline-message]');
      const styles = getComputedStyle(item);
      const storyRotate = parseFloat(styles.getPropertyValue('--timeline-story-rotate')) || 0;
      const messageRotate = parseFloat(styles.getPropertyValue('--timeline-message-rotate')) || 0;

      if (story) {
        gsap.fromTo(story,
          { yPercent: 25, rotation: storyRotate * 0.4 },
          {
            yPercent: -10,
            rotation: storyRotate,
            ease: 'none',
            scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom top', scrub: true }
          }
        );
      }

      if (message) {
        gsap.set(message, { rotation: messageRotate, transformOrigin: '50% 100%' });
        gsap.fromTo(message,
          { autoAlpha: 0, scale: 0.6, y: 40, rotation: messageRotate - 10 },
          {
            autoAlpha: 1,
            scale: 1,
            y: 0,
            rotation: messageRotate,
            duration: 0.8,
            ease: 'back.out(1.7)',
            scrollTrigger: { trigger: item, start: 'top 70%', toggleActions: 'play none none reverse' }
          }
        );
      }
    });
  });
}

// Hover: physics from Osmo's Momentum Based Hover (same multipliers as the team cards).
// Story and message already carry scroll transforms (GSAP), so the flick runs on the separate
// CSS `translate` / `rotate` properties: it stacks on top without fighting the scroll animation.
const TIMELINE_HOVER_STRENGTH = { story: 0.6, message: 1.4 }; // different pushes = they move against each other

function initTimelineHover(section, items) {
  if (typeof window.InertiaPlugin === 'undefined') return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  gsap.registerPlugin(InertiaPlugin);

  const xyMultiplier = 30;
  const rotationMultiplier = 20;
  const inertiaResistance = 200;
  const clampXY = gsap.utils.clamp(-1080, 1080);
  const clampRot = gsap.utils.clamp(-60, 60);

  let prevX = 0, prevY = 0, velX = 0, velY = 0, rafId = null;
  section.addEventListener('mousemove', (e) => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      velX = e.clientX - prevX;
      velY = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      rafId = null;
    });
  });

  items.forEach((item) => {
    const parts = [
      [item.querySelector('[data-timeline-story]'), TIMELINE_HOVER_STRENGTH.story],
      [item.querySelector('[data-timeline-message]'), TIMELINE_HOVER_STRENGTH.message]
    ].filter(([el]) => el).map(([el, strength]) => ({ el, strength, s: { x: 0, y: 0, r: 0 } }));

    item.addEventListener('mouseenter', (e) => {
      parts.forEach(({ el, strength, s }) => {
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
            el.style.rotate = s.r.toFixed(2) + 'deg';
          },
          onComplete: () => { el.style.translate = ''; el.style.rotate = ''; }
        });
      });
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTimeline);
} else {
  initTimeline();
}
