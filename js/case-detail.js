// ------------------------- Case detail (Projecten template) -------------------------
// Liike custom script for the case detail page.
//
// 1. Case colour: the hero background is bound natively in Webflow to the CMS field
//    "Case achtergrondkleur". We read it once and expose it as --case-color on <body>,
//    so other sections (topic cards) can derive their colours from it.
// 2. Hero cards: Flick Cards Slider (drag/swipe) with autoplay until the first drag.
//    Loop pauses while the hero is out of view and is off for reduced motion.
// 4. Socials buttons open in a new tab and hide when the CMS link is empty.
// 5. Mobile swipe feed ([data-case-feed]) gets data-lenis-prevent, so Lenis leaves its
//    native touch scrolling + snapping alone (desktop keeps Lenis smooth scroll over the grid).
// 3. Topic cards ([data-case-topic]): card 1 gets the case colour, every next card is
//    10% darker (HSL lightness -10 per card). Empty reactions / avatars are hidden.

const STEP_MS = 2000;   // time between swaps

function initCaseColor() {
  const hero = document.querySelector('[data-case-hero]');
  if (!hero) return;
  const color = getComputedStyle(hero).backgroundColor;
  if (color) document.body.style.setProperty('--case-color', color);
}

// Hero cards: Osmo "Flick Cards Slider" behaviour (drag/swipe, threshold, elastic settle,
// click-through), adapted for the 3 hero cards on request:
//   - works with 3 cards (Osmo needs 7): positions are the Figma layout instead of Osmo's fan
//     (centre; left/right shifted 14.6em, 2.47em down, tilted 5.57deg)
//   - autoplay: the cards keep swapping every STEP_MS until the visitor drags once
//   - the card that wraps from left to right passes behind the middle card
const HERO_POS = {
  '0':  { x: 0,      y: 0,    rot: 0,     z: 5 },
  '1':  { x: 14.6,   y: 2.47, rot: 5.57,  z: 4 },
  '-1': { x: -14.58, y: 2.47, rot: -5.57, z: 4 }
};

function initHeroSwap() {
  const wrap = document.querySelector('[data-case-hero-stories]');
  if (!wrap || wrap.hasAttribute('data-case-swap-init')) return;
  if (typeof window.gsap === 'undefined' || typeof window.Draggable === 'undefined') return;
  const order = ['left', 'center', 'right'].map((s) => wrap.querySelector(`[data-cases-story="${s}"]`));
  if (order.some((el) => !el)) return;
  wrap.setAttribute('data-case-swap-init', '');
  gsap.registerPlugin(Draggable);

  const cards = order;
  const total = cards.length;
  let activeIndex = 1; // the middle card
  const threshold = 0.07;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const diffOf = (i, current) => {
    let diff = i - current;
    if (diff > total / 2) diff -= total;
    else if (diff < -total / 2) diff += total;
    return diff;
  };
  // Positions in em of the card itself, so they follow the Osmo rem scaling
  const getConfig = (i, current) => {
    const p = HERO_POS[diffOf(i, current)];
    const em = parseFloat(getComputedStyle(cards[i]).fontSize) || 16;
    return { x: p.x * em, y: p.y * em, rot: p.rot, z: p.z };
  };

  function renderCards(currentIndex, prevIndex, instant) {
    cards.forEach((card, i) => {
      const cfg = getConfig(i, currentIndex);
      const wraps = prevIndex !== undefined && Math.abs(diffOf(i, currentIndex) - diffOf(i, prevIndex)) > 1;
      card.setAttribute('data-flick-cards-item-status', diffOf(i, currentIndex) === 0 ? 'active' : 'side');
      gsap.killTweensOf(card); // a running step (autoplay or a previous flick) never overrides this one
      card.style.zIndex = wraps ? 3 : cfg.z; // the wrapping card passes behind the middle card
      if (instant || reduced) {
        gsap.set(card, { x: cfg.x, y: cfg.y, rotation: cfg.rot, scale: 1 });
      } else if (wraps) {
        gsap.to(card, { scale: 0.92, duration: 0.25, ease: 'power2.out' });
        gsap.to(card, { scale: 1, duration: 0.3, delay: 0.35, ease: 'power2.out' });
        gsap.to(card, {
          x: cfg.x, y: cfg.y, rotation: cfg.rot, duration: 0.6, ease: 'power3.inOut',
          onComplete: () => { card.style.zIndex = cfg.z; }
        });
      } else {
        gsap.to(card, { duration: 0.42, ease: 'elastic.out(1, 0.75)', x: cfg.x, y: cfg.y, rotation: cfg.rot, scale: 1 });
      }
    });
  }

  const go = (shift) => {
    const prev = activeIndex;
    activeIndex = (activeIndex + shift + total) % total;
    renderCards(activeIndex, prev);
  };

  renderCards(activeIndex, undefined, true);
  window.addEventListener('resize', () => renderCards(activeIndex, undefined, true));

  // Autoplay until the first drag
  let timer = null;
  let visible = false;
  let userTook = reduced;
  const start = () => { if (!timer && !userTook) timer = setInterval(() => go(1), STEP_MS); };
  const stop = () => { clearInterval(timer); timer = null; };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible && !document.hidden ? start() : stop();
  }).observe(wrap);
  document.addEventListener('visibilitychange', () => { document.hidden || !visible ? stop() : start(); });

  // Draggers (Osmo)
  const draggers = cards.map((card) => {
    const dragger = document.createElement('div');
    dragger.setAttribute('data-flick-cards-dragger', '');
    card.appendChild(dragger);
    return dragger;
  });
  wrap.setAttribute('data-flick-drag-status', 'grab');

  let pressClientX = 0;
  let pressClientY = 0;
  let sliderWidth = wrap.offsetWidth;

  Draggable.create(draggers, {
    type: 'x',
    edgeResistance: 0.8,
    bounds: { minX: -sliderWidth / 2, maxX: sliderWidth / 2 },
    inertia: false,

    onPress() {
      userTook = true;
      stop();
      sliderWidth = wrap.offsetWidth;
      this.applyBounds({ minX: -sliderWidth / 2, maxX: sliderWidth / 2 });
      pressClientX = this.pointerEvent.clientX;
      pressClientY = this.pointerEvent.clientY;
      wrap.setAttribute('data-flick-drag-status', 'grabbing');
      cards.forEach((card) => {
        gsap.killTweensOf(card);
        card.style.zIndex = getConfig(cards.indexOf(card), activeIndex).z;
      });
    },

    onDrag() {
      const rawProgress = this.x / sliderWidth;
      const progress = Math.min(1, Math.abs(rawProgress));
      const direction = rawProgress > 0 ? -1 : 1;
      const nextIndex = (activeIndex + direction + total) % total;

      cards.forEach((card, i) => {
        const from = getConfig(i, activeIndex);
        const to = getConfig(i, nextIndex);
        const mix = (prop) => from[prop] + (to[prop] - from[prop]) * progress;
        gsap.set(card, { x: mix('x'), y: mix('y'), rotation: mix('rot'), scale: 1 });
      });
    },

    onRelease() {
      wrap.setAttribute('data-flick-drag-status', 'grab');

      const releaseClientX = this.pointerEvent.clientX;
      const releaseClientY = this.pointerEvent.clientY;
      const dragDistance = Math.hypot(releaseClientX - pressClientX, releaseClientY - pressClientY);

      const raw = this.x / sliderWidth;
      let shift = 0;
      if (raw > threshold) shift = -1;
      else if (raw < -threshold) shift = 1;

      // Osmo re-renders only on a shift; a short drag snaps back to the current layout
      if (shift !== 0) go(shift);
      else renderCards(activeIndex);

      gsap.to(this.target, { x: 0, duration: 0.3, ease: 'power1.out' });

      if (dragDistance < 4) {
        this.target.style.pointerEvents = 'none';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const el = document.elementFromPoint(releaseClientX, releaseClientY);
            if (el) el.dispatchEvent(new MouseEvent('click', { view: window, bubbles: true, cancelable: true }));
            this.target.style.pointerEvents = 'auto';
          });
        });
      }
    }
  });
}

function parseRgb(str) {
  const m = str && str.match(/\d+(\.\d+)?/g);
  return m && m.length >= 3 ? m.slice(0, 3).map(Number) : null;
}

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function initTopicColors() {
  const topics = document.querySelectorAll('[data-case-topic]');
  if (!topics.length) return;
  const hero = document.querySelector('[data-case-hero]');
  const rgb = parseRgb(hero && getComputedStyle(hero).backgroundColor);
  if (!rgb) return;
  const [h, s, l] = rgbToHsl(rgb);
  topics.forEach((card, i) => {
    const light = Math.max(l - i * 10, 4);
    card.style.backgroundColor = `hsl(${h.toFixed(1)}, ${s.toFixed(1)}%, ${light.toFixed(1)}%)`;
  });
}

function hideEmptyReactions() {
  document.querySelectorAll('[data-case-reaction]').forEach((el) => {
    const text = el.querySelector('.timeline_message-text');
    if (!text || !text.textContent.trim()) el.setAttribute('data-empty', '');
    const avatar = el.querySelector('.timeline_avatar');
    if (avatar && (!avatar.getAttribute('src') || avatar.classList.contains('w-dyn-bind-empty'))) {
      avatar.setAttribute('data-empty', '');
    }
  });
}

function initSocialLinks() {
  document.querySelectorAll('[data-case-social]').forEach((link) => {
    const href = (link.getAttribute('href') || '').trim();
    if (!href || href === '#') { link.setAttribute('data-empty', ''); return; }
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener');
  });
}

function initFeed() {
  if (!window.matchMedia('(max-width: 767px)').matches) return;
  document.querySelectorAll('[data-case-feed]').forEach((feed) => feed.setAttribute('data-lenis-prevent', ''));
}

// 6. "Meer socials": Webflow outputs "#" for the card link inside the related-cases list on the
//    template page, so the link is built from the case slug ([data-case-slug]).
function initRelatedLinks() {
  document.querySelectorAll('[data-case-related] [data-case-slug]').forEach((link) => {
    const slug = (link.getAttribute('data-case-slug') || '').trim();
    const href = link.getAttribute('href') || '';
    if (slug && (!href || href === '#')) link.setAttribute('href', `/projecten/${slug}`);
  });
}

function initCaseDetail() {
  initCaseColor();
  initHeroSwap();
  initTopicColors();
  hideEmptyReactions();
  initSocialLinks();
  initFeed();
  initRelatedLinks();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCaseDetail);
} else {
  initCaseDetail();
}
