// ------------------------- Case detail (Projecten template) -------------------------
// Liike custom script for the case detail page.
//
// 1. Case colour: the hero background is bound natively in Webflow to the CMS field
//    "Case achtergrondkleur". We read it once and expose it as --case-color on <body>,
//    so other sections (topic cards) can derive their colours from it.
// 2. Hero cards swap places in a loop: center -> left -> (behind) -> right -> center.
//    Positions live in css/case-detail.css ([data-case-slot]); JS only changes the slot.
//    Loop pauses while the hero is out of view and is off for reduced motion.
// 4. Socials buttons open in a new tab and hide when the CMS link is empty.
// 5. Mobile swipe feed ([data-case-feed]) gets data-lenis-prevent, so Lenis leaves its
//    native touch scrolling + snapping alone (desktop keeps Lenis smooth scroll over the grid).
// 3. Topic cards ([data-case-topic]): card 1 gets the case colour, every next card is
//    10% darker (HSL lightness -10 per card). Empty reactions / avatars are hidden.

const STEP_MS = 2000;   // time between swaps
const BACK_MS = 450;    // time the card spends passing behind the middle card

function initCaseColor() {
  const hero = document.querySelector('[data-case-hero]');
  if (!hero) return;
  const color = getComputedStyle(hero).backgroundColor;
  if (color) document.body.style.setProperty('--case-color', color);
}

function initHeroSwap() {
  const wrap = document.querySelector('[data-case-hero-stories]');
  if (!wrap || wrap.hasAttribute('data-case-swap-init')) return;
  wrap.setAttribute('data-case-swap-init', '');

  const cards = {
    left: wrap.querySelector('[data-cases-story="left"]'),
    center: wrap.querySelector('[data-cases-story="center"]'),
    right: wrap.querySelector('[data-cases-story="right"]')
  };
  if (!cards.left || !cards.center || !cards.right) return;

  // Start in the static layout
  Object.entries(cards).forEach(([slot, el]) => el.setAttribute('data-case-slot', slot));

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let timer = null;
  let visible = false;

  const step = () => {
    const all = [...wrap.querySelectorAll('[data-case-slot]')];
    const bySlot = (s) => all.find((el) => el.getAttribute('data-case-slot') === s);
    const c = bySlot('center');
    const l = bySlot('left');
    const r = bySlot('right');
    if (!c || !l || !r) return;

    c.setAttribute('data-case-slot', 'left');
    r.setAttribute('data-case-slot', 'center');
    // Left card passes behind the middle card on its way to the right
    l.setAttribute('data-case-slot', 'back');
    setTimeout(() => l.setAttribute('data-case-slot', 'right'), BACK_MS);
  };

  const start = () => { if (!timer) timer = setInterval(step, STEP_MS); };
  const stop = () => { clearInterval(timer); timer = null; };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible && !document.hidden ? start() : stop();
  }).observe(wrap);

  document.addEventListener('visibilitychange', () => {
    document.hidden || !visible ? stop() : start();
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
