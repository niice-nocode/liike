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
// Hover strength per part: TIMELINE_HOVER_STRENGTH (message moves more than the story).
// Lanes (right / left / centre-right) are set here per order; positions live in css/timeline.css.

import { initMomentumParts } from './momentum-parts.js';

const TIMELINE_HOVER_STRENGTH = { story: 0.6, message: 1.4 };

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

    initMomentumParts(section, [...items].map((item) => ({
      trigger: item,
      parts: [
        { el: item.querySelector('[data-timeline-story]'), strength: TIMELINE_HOVER_STRENGTH.story },
        { el: item.querySelector('[data-timeline-message]'), strength: TIMELINE_HOVER_STRENGTH.message }
      ]
    })));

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

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTimeline);
} else {
  initTimeline();
}
