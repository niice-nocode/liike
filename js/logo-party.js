// ------------------------- Logo party (nav logo hover) -------------------------
// Figma 5513-978: the four blocks that form the "ii" in LIIKE pop out one by one, clockwise
// (top-right, bottom-right, bottom-left, top-left), and snap back into the logo.
// The logo is an <img> in Global / Nav; to move the blocks we swap it for the same SVG inline
// (fetched once from the Webflow CDN). If that fails, the normal image simply stays.
// Blocks in the exported SVG: Vector_4 top-right, Vector_6 bottom-right, Vector_2 bottom-left,
// Vector_8 top-left (Vector_3/5/7/9 are duplicates and are removed).

const LOGO_SELECTOR = 'img.navigation_logo, img.navigation_mobile-logo';
const BLOCKS = [
  // id,        outward push (in % of the block),      tilt
  { id: 'Vector_4', xPercent: 12, yPercent: -38, rotation: 10 },  // top-right
  { id: 'Vector_6', xPercent: 14, yPercent: 34, rotation: 12 },   // bottom-right
  { id: 'Vector_2', xPercent: -14, yPercent: 34, rotation: -12 }, // bottom-left
  { id: 'Vector_8', xPercent: -12, yPercent: -38, rotation: -10 } // top-left
];

async function inlineLogo(img) {
  const res = await fetch(img.currentSrc || img.src);
  if (!res.ok) return null;
  const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) return null;

  ['Vector_3', 'Vector_5', 'Vector_7', 'Vector_9'].forEach((id) => svg.querySelector('#' + id)?.remove());
  svg.querySelectorAll('[id]').forEach((el) => {
    el.setAttribute('data-logo-part', el.id);
    el.removeAttribute('id');
  });
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.removeAttribute('preserveAspectRatio');
  svg.removeAttribute('style');
  svg.setAttribute('class', img.className);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', img.alt || 'Liike');
  svg.style.display = 'block';
  svg.style.height = 'auto';
  svg.style.overflow = 'visible';

  const inline = document.importNode(svg, true);
  img.replaceWith(inline);
  return inline;
}

function addParty(svg) {
  const parts = BLOCKS.map((b) => ({ ...b, el: svg.querySelector(`[data-logo-part="${b.id}"]`) })).filter((b) => b.el);
  if (parts.length !== 4) return;
  gsap.set(parts.map((p) => p.el), { transformBox: 'fill-box', transformOrigin: '50% 50%' });

  const tl = gsap.timeline({ paused: true });
  parts.forEach((p, i) => {
    tl.to(p.el, { xPercent: p.xPercent, yPercent: p.yPercent, rotation: p.rotation, scale: 1.12, duration: 0.16, ease: 'power2.out' }, i * 0.09)
      .to(p.el, { xPercent: 0, yPercent: 0, rotation: 0, scale: 1, duration: 0.5, ease: 'back.out(3)' }, i * 0.09 + 0.16);
  });

  const trigger = svg.closest('a') || svg;
  trigger.addEventListener('mouseenter', () => {
    if (!tl.isActive()) tl.restart();
  });
}

function initLogoParty() {
  const party = typeof window.gsap !== 'undefined'
    && window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll(LOGO_SELECTOR).forEach((img) => {
    // The mobile logo is always inlined: its colour switches (light bar / dark open menu) in css/navigation.css
    const mobile = img.classList.contains('navigation_mobile-logo');
    if (!party && !mobile) return;
    inlineLogo(img).then((svg) => svg && party && addParty(svg)).catch(() => {});
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLogoParty);
} else {
  initLogoParty();
}
