// ------------------------- Liike Steps (Start being social) -------------------------
// Sticky image stack next to scrolling steps. Based on the Osmo "Sticky Features"
// idea (active step drives the visual), but in the Figma layout: the steps stay
// readable in a normal column and the image for the active step pops onto the
// sticky stack.
//
// Webflow structure:
// section[data-steps]
//   [data-step] (Card / Step, in the slot)  >  img[data-step-image]
//   [data-steps-visual]  >  .steps_back (x2)  +  [data-steps-stack]
// ------------------------------------------------------------------------------------

const TILTS = [0, 3, -2.5, 2, -3.5]; // resting tilt per card on the stack

function initSteps() {
  const sections = document.querySelectorAll('[data-steps]');
  if (!sections.length || typeof window.gsap === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  sections.forEach((section) => {
    const steps = [...section.querySelectorAll('[data-step]')];
    const stack = section.querySelector('[data-steps-stack]');
    const visual = section.querySelector('[data-steps-visual]');
    if (!steps.length || !stack) return;
    const backs = visual ? visual.querySelectorAll('.steps_back') : [];

    // One card per step, built from the step's own image
    const cards = steps.map((step, i) => {
      const card = document.createElement('div');
      card.className = 'steps_card';
      const img = step.querySelector('[data-step-image]');
      if (img) {
        const clone = img.cloneNode(true);
        clone.removeAttribute('data-step-image');
        clone.removeAttribute('srcset');
        clone.removeAttribute('sizes');
        clone.loading = 'lazy';
        card.appendChild(clone);
      }
      card.style.zIndex = i + 1;
      stack.appendChild(card);
      gsap.set(card, { rotation: TILTS[i % TILTS.length], autoAlpha: i === 0 ? 1 : 0 });
      return card;
    });

    let current = 0;

    const popIn = (card, i) => {
      if (reduceMotion) return gsap.set(card, { autoAlpha: 1 });
      const dir = i % 2 ? 1 : -1;
      gsap.fromTo(card,
        { autoAlpha: 0, scale: 0.55, rotation: TILTS[i % TILTS.length] + dir * 14, yPercent: 12 },
        { autoAlpha: 1, scale: 1, rotation: TILTS[i % TILTS.length], yPercent: 0, duration: 0.65, ease: 'back.out(1.8)', overwrite: true }
      );
    };

    const popOut = (card, i) => {
      if (reduceMotion) return gsap.set(card, { autoAlpha: 0 });
      const dir = i % 2 ? 1 : -1;
      gsap.to(card, { autoAlpha: 0, scale: 0.7, rotation: TILTS[i % TILTS.length] + dir * 10, yPercent: 8, duration: 0.35, ease: 'power2.in', overwrite: true });
    };

    const bump = () => {
      if (reduceMotion || !backs.length) return;
      gsap.fromTo(backs, { scale: 0.96 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', overwrite: true });
    };

    const setActive = (next) => {
      if (next === current) return;
      if (next > current) {
        for (let i = current + 1; i <= next; i++) popIn(cards[i], i);
      } else {
        for (let i = current; i > next; i--) popOut(cards[i], i);
      }
      steps.forEach((s, i) => s.classList.toggle('is-active', i === next));
      current = next;
      bump();
    };

    steps[0].classList.add('is-active');

    // A step becomes active once its top passes the middle of the screen
    steps.forEach((step, i) => {
      ScrollTrigger.create({
        trigger: step,
        start: 'top 55%',
        onEnter: () => setActive(i),
        onLeaveBack: () => setActive(Math.max(0, i - 1)),
      });
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSteps);
} else {
  initSteps();
}
