// ------------------------- Queued Scroll Reveal by Osmo -------------------------
// Used for the masonry grid on the case detail page (Collection List [data-queued-reveal-group]
// [data-queued-reveal-children]). Osmo code below is unchanged; only the init wrapper is Liike's.
// On mobile the case grid is a swipe feed ([data-case-feed]), so it is taken out of the reveal there.

function initQueuedScrollReveal() {
  const queue = [];
  let isRunning = false;

  document.querySelectorAll('[data-queued-reveal-group]').forEach((group) => {
    const items = group.hasAttribute('data-queued-reveal-children') ? [...group.children] : [...group.querySelectorAll('[data-queued-reveal-item]')];
    if (!items.length) return;

    items.forEach((item) => {
      if (item.getBoundingClientRect().bottom <= 0) return;

      // Set items on load
      gsap.set(item, {autoAlpha: 0, y: "4em"});

      ScrollTrigger.create({
        trigger: item,
        start: 'top 100%', // Reveal offset
        once: true,
        onEnter: () => {
          queue.push(item);
          if (queue.length > 12) reveal(queue.shift()); // Max queue length

          if (!isRunning) {
            isRunning = true;
            gsap.delayedCall(0.1, revealNext); // Delay
          }
        }
      });
    });
  });

  function reveal(item) {
    gsap.to(item, {autoAlpha: 1, duration: 1.2, ease: 'power1.out', clearProps: "opacity, visibility"});
    gsap.to(item, {y: "0em", duration: 1.2, ease: 'expo.out', clearProps: "transform"});
  }

  function revealNext() {
    const item = queue.shift();
    if (!item) {isRunning = false; return;}

    // Animate items on scroll
    reveal(item);
    gsap.delayedCall(0.075, revealNext); // Stagger
  }
}

// Initialize Queued Scroll Reveal (Liike wrapper)
function startQueuedScrollReveal() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.matchMedia('(max-width: 767px)').matches) {
    document.querySelectorAll('[data-case-feed][data-queued-reveal-group]')
      .forEach((el) => el.removeAttribute('data-queued-reveal-group'));
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  initQueuedScrollReveal();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startQueuedScrollReveal);
} else {
  startQueuedScrollReveal();
}
