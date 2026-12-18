// ------------------------- Team: Overlapping Slider on tablet/mobile (Osmo Supply) -------------------------
// On desktop the team stays a grid. Up to 991px the same CMS list becomes Osmo's Overlapping Slider:
// drag (or arrow keys) and the cards behind slide under, shrink and tilt. It loops endlessly.
// No extra Webflow structure: this wrapper puts Osmo's attributes on the existing elements while the
// breakpoint matches and removes them again (and GSAP reverts every inline style) above it.
//   [data-team] section > div (init) > .team_collection (collection) > .team_list (list) > [data-team-item] (item)
// Optional on the section: data-scale / data-rotate (Osmo defaults 0.45 / -8).
// Runs after js/team.js, so it works on the random selection that script keeps.

// ---- Osmo's setupOverlappingSlider, as delivered, with two Liike changes (marked):
//      touch-action pan-y (so the page still scrolls vertically on a phone), an endless loop option,
//      and it returns a cleanup.
function setupOverlappingSlider(init, loop = false) {
  // --- attributes with defaults
  const minScale = +(init.getAttribute('data-scale')  ?? 0.45);
  const maxRotation = +(init.getAttribute('data-rotate') ?? -8);
  const inertia = true;

  const wrap = init.querySelector('[data-overlap-slider-collection]');
  const slider = init.querySelector('[data-overlap-slider-list]');
  // Liike (loop): the list is the original set plus a copy before and after it; we start in the middle
  // set and, once a move has settled, jump back by one set length. Cards behind the active one are
  // stacked on top of each other, so the jump is invisible.
  const originals = Array.from(init.querySelectorAll('[data-overlap-slider-item]'));
  const setSize = originals.length;
  let clones = [];
  if (loop && setSize > 1) {
    const listEl = init.querySelector('[data-overlap-slider-list]');
    const makeClone = (el) => {
      const c = el.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('data-overlap-slider-clone', '');
      c.querySelectorAll('a, button').forEach((a) => a.setAttribute('tabindex', '-1'));
      return c;
    };
    const before = originals.map(makeClone);
    const after = originals.map(makeClone);
    before.forEach((c) => listEl.insertBefore(c, originals[0]));
    after.forEach((c) => listEl.appendChild(c));
    clones = before.concat(after);
  }
  const slides = Array.from(init.querySelectorAll('[data-overlap-slider-item]'));

  if (!wrap || !slider || !slides.length) {
    console.warn("OverlappingSlider: missing required structure. Check Osmo Vault documentation please.");
    return;
  }

  wrap.style.touchAction = 'pan-y'; // Liike: was 'none'
  wrap.style.userSelect = 'none';

  let spacing = 0;
  let slideW = 0;
  let maxDrag = 0;
  let dragX = 0;
  let draggable;
  let started = false;
  let currentIndex = 0;

  // simple clamp that always uses latest maxDrag
  function clamp(value) {
    if (maxDrag <= 0) return 0;
    return Math.min(Math.max(value, 0), maxDrag);
  }

  // Liike (loop): keep the position inside the middle set
  function normalize() {
    if (!clones.length || spacing <= 0) return;
    const idx = Math.round(dragX / spacing);
    let shift = 0;
    if (idx >= setSize * 2) shift = -setSize;
    else if (idx < setSize) shift = setSize;
    if (!shift) return;
    dragX += shift * spacing;
    currentIndex = Math.round(dragX / spacing);
    gsap.set(slider, { x: -dragX });
    if (draggable) draggable.update();
    update();
  }

  function update() {
    // move the whole list
    gsap.set(slider, { x: -dragX });

    // update each slide's overlap transform
    slides.forEach((slide, i) => {
      const threshold = i * spacing;
      const local = Math.max(0, dragX - threshold);
      const t = spacing > 0 ? Math.min(local / spacing, 1) : 0;

      gsap.set(slide, {
        x: local,
        scale: 1 - (1 - minScale) * t,
        rotation: maxRotation * t,
        transformOrigin: '75% center'
      });
    });
  }

  function recalc() {
    if (!slides.length) return;

    // measure one slide to get width + margin-right as "gap"
    const style = getComputedStyle(slides[0]);
    const gapRight = parseFloat(style.marginRight) || 0;

    slideW = slides[0].offsetWidth;
    spacing = slideW + gapRight;
    maxDrag = spacing * (slides.length - 1);

    // Liike (loop): start on the first original card (middle set)
    if (clones.length && !started) { dragX = setSize * spacing; currentIndex = setSize; started = spacing > 0; }

    // keep dragX within new bounds
    dragX = clamp(dragX);
    update();

    if (draggable) {
      draggable.applyBounds({ minX: -maxDrag, maxX: 0 });
    }
  }

  // create draggable
  draggable = Draggable.create(slider, {
    type: 'x',
    bounds: { minX: -maxDrag, maxX: 0 }, // will be updated after recalc
    inertia,
    maxDuration: 1,
    snap: true
      ? (raw) => {
          // raw is the x value
          const d = clamp(-raw);
          const idx = spacing > 0 ? Math.round(d / spacing) : 0;
          return -idx * spacing;
        }
      : false,
    onDrag() {
      dragX = clamp(-this.x);
      update();
    },
    onThrowUpdate() {
      dragX = clamp(-this.x);
      update();
    },
    // Liike: keep the keyboard index in sync and wrap around when looping
    onThrowComplete() {
      currentIndex = spacing > 0 ? Math.round(dragX / spacing) : 0;
      normalize();
    },
    onDragEnd() {
      currentIndex = spacing > 0 ? Math.round(clamp(-this.endX) / spacing) : 0;
    }
  })[0];

  // recalc on resize
  const ro = new ResizeObserver(() => {
    recalc();
  });
  ro.observe(init);

  // keyboard navigation (arrow left/right)
  let active = false;

  // helper function to switch slides
  function goToSlide(idx) {
    idx = Math.max(0, Math.min(idx, slides.length - 1));
    currentIndex = idx;

    const targetX = idx * spacing;

    gsap.to({ value: dragX }, {
      value: targetX,
      duration: 0.35,
      ease: "power4.out",
      onUpdate: function () {
        dragX = this.targets()[0].value;
        gsap.set(slider, { x: -dragX });
        update(); // animate overlap transforms properly
      },
      onComplete: () => { if (draggable) draggable.update(); normalize(); } // Liike (loop)
    });

    wrap.setAttribute("aria-label", `Slide ${idx + 1} of ${slides.length}`);
  }

  // Observe visibility
  const io = new IntersectionObserver(entries => {
    active = entries[0].isIntersecting;
  }, {
    threshold: 0.25 // slider must be at least 25% visible
  });

  io.observe(init);

  // Aria labels for accessibility
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-roledescription", "carousel");
  wrap.setAttribute("aria-label", "Testimonial slider");

  // key listener
  function onKey(e) {
    if (!active) return; // only respond when slider in view

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToSlide(currentIndex - 1);
    }

    if (e.key === "ArrowRight") {
      e.preventDefault();
      goToSlide(currentIndex + 1);
    }
  }
  window.addEventListener("keydown", onKey);

  // initial layout
  recalc();

  // Liike: cleanup when leaving the breakpoint
  return () => {
    ro.disconnect();
    io.disconnect();
    window.removeEventListener("keydown", onKey);
    if (draggable) draggable.kill();
    clones.forEach((c) => c.remove());
    wrap.style.touchAction = '';
    wrap.style.userSelect = '';
    ['role', 'aria-roledescription', 'aria-label'].forEach((a) => wrap.removeAttribute(a));
  };
}

// ------------------------- Liike init wrapper -------------------------
const TEAM_SLIDER_MQ = '(max-width: 991px)';

function initTeamSlider() {
  if (typeof window.gsap === 'undefined' || typeof window.Draggable === 'undefined') return;
  gsap.registerPlugin(Draggable, InertiaPlugin);

  document.querySelectorAll('[data-team]').forEach((section) => {
    const list = section.querySelector('.team_list');
    const collection = list && list.closest('.team_collection');
    const init = collection && collection.parentElement;
    const items = list ? [...list.querySelectorAll(':scope > [data-team-item]')] : [];
    if (!init || items.length < 2) return;

    const mm = gsap.matchMedia();
    mm.add(TEAM_SLIDER_MQ, () => {
      init.setAttribute('data-overlap-slider-init', '');
      ['data-scale', 'data-rotate'].forEach((a) => section.hasAttribute(a) && init.setAttribute(a, section.getAttribute(a)));
      collection.setAttribute('data-overlap-slider-collection', '');
      list.setAttribute('data-overlap-slider-list', '');
      items.forEach((item) => item.setAttribute('data-overlap-slider-item', ''));
      const cleanup = setupOverlappingSlider(init, true); // loop: endless in both directions
      collection.setAttribute('aria-label', 'Ons team');

      return () => {
        if (cleanup) cleanup();
        ['data-overlap-slider-init', 'data-scale', 'data-rotate'].forEach((a) => init.removeAttribute(a));
        collection.removeAttribute('data-overlap-slider-collection');
        list.removeAttribute('data-overlap-slider-list');
        items.forEach((item) => item.removeAttribute('data-overlap-slider-item'));
      };
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTeamSlider);
} else {
  initTeamSlider();
}
