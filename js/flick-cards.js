// ------------------------- Flick Cards Slider (Osmo) -------------------------
// Osmo Supply "Flick Cards Slider", code kept as delivered. Liike changes, on request:
//   - snappier: card tween 0.6s elastic.out(1.2, 1) -> 0.42s elastic.out(1, 0.75)
//   - lower swipe threshold (0.1 -> 0.07) so a short flick already moves on
//   - init wrapper (readyState) + guard when GSAP/Draggable did not load
//   - Liike pop-in: the cards pop in on scroll (animates the inner .skills_card, so the
//     Osmo transforms on [data-flick-cards-item] stay untouched)
// Used in Section / Skills ("Wat we kunnen"). Needs at least 7 cards to drag.
// -----------------------------------------------------------------------------

function initFlickCards() {
  const sliders = document.querySelectorAll('[data-flick-cards-init]');

  sliders.forEach(slider => {
    const list = slider.querySelector('[data-flick-cards-list]');
    const cards = Array.from(list.querySelectorAll('[data-flick-cards-item]'));
    const total = cards.length;
    let activeIndex = 0;

    const sliderWidth = slider.offsetWidth;
    const threshold = 0.07;

    // Generate draggers inside each card and store references
    const draggers = [];
    cards.forEach(card => {
      const dragger = document.createElement('div');
      dragger.setAttribute('data-flick-cards-dragger', '');
      card.appendChild(dragger);
      draggers.push(dragger);
    });

    // Set initial drag status
    slider.setAttribute('data-flick-drag-status', 'grab');

    function getConfig(i, currentIndex) {
      let diff = i - currentIndex;
      if (diff > total / 2) diff -= total;
      else if (diff < -total / 2) diff += total;

      switch (diff) {
        case  0: return { x: 0,   y: 0,   rot: 0,  s: 1,   o: 1, z: 5 };
        case  1: return { x: 25,  y: 1,   rot: 10, s: 0.9, o: 1, z: 4 };
        case -1: return { x: -25, y: 1,   rot: -10,s: 0.9, o: 1, z: 4 };
        case  2: return { x: 45,  y: 5,   rot: 15, s: 0.8, o: 1, z: 3 };
        case -2: return { x: -45, y: 5,   rot: -15,s: 0.8, o: 1, z: 3 };
        default:
          const dir = diff > 0 ? 1 : -1;
          return { x: 55 * dir, y: 5, rot: 20 * dir, s: 0.6, o: 0, z: 2 };
      }
    }

    function renderCards(currentIndex) {
      cards.forEach((card, i) => {
        const cfg = getConfig(i, currentIndex);
        let status;

        if (cfg.x === 0)        status = 'active';
        else if (cfg.x === 25)  status = '2-after';
        else if (cfg.x === -25) status = '2-before';
        else if (cfg.x === 45)  status = '3-after';
        else if (cfg.x === -45) status = '3-before';
        else                    status = 'hidden';

        card.setAttribute('data-flick-cards-item-status', status);
        card.style.zIndex = cfg.z;

        gsap.to(card, {
          duration: 0.42,
          ease: 'elastic.out(1, 0.75)',
          xPercent: cfg.x,
          yPercent: cfg.y,
          rotation: cfg.rot,
          scale: cfg.s,
          opacity: cfg.o
        });
      });
    }

    renderCards(activeIndex);

    if (total < 7) {
      console.log('Not minimum of 7 cards');
      return;
    }

    let pressClientX = 0;
    let pressClientY = 0;

    Draggable.create(draggers, {
      type: 'x',
      edgeResistance: 0.8,
      bounds: { minX: -sliderWidth / 2, maxX: sliderWidth / 2 },
      inertia: false,

      onPress() {
        pressClientX = this.pointerEvent.clientX;
        pressClientY = this.pointerEvent.clientY;
        slider.setAttribute('data-flick-drag-status', 'grabbing');
      },

      onDrag() {
        const rawProgress = this.x / sliderWidth;
        const progress = Math.min(1, Math.abs(rawProgress));
        const direction = rawProgress > 0 ? -1 : 1;
        const nextIndex = (activeIndex + direction + total) % total;

        cards.forEach((card, i) => {
          const from = getConfig(i, activeIndex);
          const to = getConfig(i, nextIndex);
          const mix = prop => from[prop] + (to[prop] - from[prop]) * progress;

          gsap.set(card, {
            xPercent: mix('x'),
            yPercent: mix('y'),
            rotation: mix('rot'),
            scale: mix('s'),
            opacity: mix('o')
          });
        });
      },

      onRelease() {
        slider.setAttribute('data-flick-drag-status', 'grab');

        const releaseClientX = this.pointerEvent.clientX;
        const releaseClientY = this.pointerEvent.clientY;
        const dragDistance = Math.hypot(releaseClientX - pressClientX, releaseClientY - pressClientY);

        const raw = this.x / sliderWidth;
        let shift = 0;
        if (raw > threshold) shift = -1;
        else if (raw < -threshold) shift = 1;

        if (shift !== 0) {
          activeIndex = (activeIndex + shift + total) % total;
          renderCards(activeIndex);
        }

        gsap.to(this.target, {
          x: 0,
          duration: 0.3,
          ease: 'power1.out'
        });

        if (dragDistance < 4) {
          // Temporarily allow clicks to pass through
          this.target.style.pointerEvents = 'none';

          // Allow the DOM to register pointer-through
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              const el = document.elementFromPoint(releaseClientX, releaseClientY);
              if (el) {
                const evt = new MouseEvent('click', {
                  view: window,
                  bubbles: true,
                  cancelable: true
                });
                el.dispatchEvent(evt);
              }

              // Restore pointer events
              this.target.style.pointerEvents = 'auto';
            });
          });
        }
      }
    });
  });
}

// Liike: cards pop in from the centre outwards when the fan scrolls into view
function initFlickCardsPopIn() {
  if (typeof window.ScrollTrigger === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  document.querySelectorAll('[data-flick-cards-init]').forEach((slider) => {
    const items = Array.from(slider.querySelectorAll('[data-flick-cards-item]'));
    if (!items.length) return;
    const total = items.length;

    // Order: front card first, then its neighbours left/right
    const distance = (i) => {
      let d = Math.abs(i);
      if (d > total / 2) d = total - d;
      return d;
    };
    const inners = items.map((item) => item.firstElementChild).filter(Boolean);
    gsap.set(inners, { autoAlpha: 0, scale: 0.4, yPercent: 30 });

    ScrollTrigger.create({
      trigger: slider,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        inners.forEach((inner, i) => {
          gsap.to(inner, {
            autoAlpha: 1,
            scale: 1,
            yPercent: 0,
            rotation: 0,
            duration: 0.7,
            ease: 'back.out(1.7)',
            delay: distance(i) * 0.09,
            clearProps: 'transform,opacity,visibility',
          });
        });
      },
    });
  });
}

function startFlickCards() {
  if (!document.querySelector('[data-flick-cards-init]')) return;
  if (typeof window.gsap === 'undefined' || typeof window.Draggable === 'undefined') return;
  gsap.registerPlugin(Draggable);
  initFlickCards();
  initFlickCardsPopIn();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startFlickCards);
} else {
  startFlickCards();
}
