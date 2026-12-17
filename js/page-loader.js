// ------------------------- Page loader (homepage, first visit) -------------------------
// "Logo explosion": the four blocks of the "ii" fly in from the corners and slam together, L and KE
// slide in, a few like-notifications pop around it, then the screen breaks into four panels that fly
// out to the corners and reveal the hero.
// - Only on the homepage, once per browser session (sessionStorage). Add ?loader to the URL to see it again.
// - The inline script in the site head sets html[data-loader] before first paint (no flash of the page).
// - Logo = the nav logo SVG (same file, fetched inline). No extra assets.
// - Skipped with prefers-reduced-motion. Safety timeout removes it no matter what.

const KEY = 'liike-loader-seen';

const PINGS = [
  '<span class="page-loader_ping-heart">♥</span> 1.204 likes',
  '@jouwmerk is nu social',
  '<span class="page-loader_ping-heart">♥</span> Liike vind je leuk'
];

function finish() {
  document.documentElement.removeAttribute('data-loader');
  document.documentElement.removeAttribute('data-loader-ready');
  document.querySelector('.page-loader')?.remove();
  if (window.lenis) window.lenis.start();
}

async function getLogo() {
  const img = document.querySelector('img.navigation_logo, svg.navigation_logo');
  if (img && img.tagName.toLowerCase() === 'svg') return img.cloneNode(true);
  if (!img) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1500);
  try {
    const text = await (await fetch(img.currentSrc || img.src, { signal: ctrl.signal })).text();
    const svg = new DOMParser().parseFromString(text, 'image/svg+xml').querySelector('svg');
    if (!svg) return null;
    ['Vector_3', 'Vector_5', 'Vector_7', 'Vector_9'].forEach((id) => svg.querySelector('#' + id)?.remove());
    svg.querySelectorAll('[id]').forEach((el) => { el.setAttribute('data-logo-part', el.id); el.removeAttribute('id'); });
    return document.importNode(svg, true);
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function runLoader() {
  const root = document.documentElement;
  if (!root.hasAttribute('data-loader')) return;
  const safety = setTimeout(finish, 6000);

  if (typeof window.gsap === 'undefined') { finish(); return; }
  if (window.lenis) window.lenis.stop();

  const loader = document.createElement('div');
  loader.className = 'page-loader';
  loader.setAttribute('aria-hidden', 'true');
  loader.innerHTML =
    ['tl', 'tr', 'bl', 'br'].map((p) => `<div class="page-loader_panel is-${p}"></div>`).join('') +
    '<div class="page-loader_stage">' +
    PINGS.map((t, i) => `<div class="page-loader_ping is-${i + 1}">${t}</div>`).join('') +
    '</div>';
  document.body.appendChild(loader);
  root.setAttribute('data-loader-ready', '');

  const stage = loader.querySelector('.page-loader_stage');
  const logo = await getLogo();
  if (!logo) { gsap.to(loader, { autoAlpha: 0, duration: 0.4, onComplete: () => { clearTimeout(safety); finish(); } }); return; }

  ['width', 'height', 'preserveAspectRatio', 'style', 'class'].forEach((a) => logo.removeAttribute(a));
  logo.setAttribute('class', 'page-loader_logo');
  stage.appendChild(logo);

  const part = (id) => logo.querySelector(`[data-logo-part="${id}"]`);
  const blocks = [
    { el: part('Vector_8'), x: -60, y: -60, r: -50 }, // top-left block from top-left corner
    { el: part('Vector_4'), x: 60, y: -60, r: 45 },   // top-right
    { el: part('Vector_6'), x: 60, y: 60, r: -40 },   // bottom-right
    { el: part('Vector_2'), x: -60, y: 60, r: 55 }    // bottom-left
  ].filter((b) => b.el);
  const L = part('Vector_10');
  const KE = [part('Vector'), part('Vector_11')].filter(Boolean);
  const reg = part('Vector_12');
  const pings = [...loader.querySelectorAll('.page-loader_ping')];
  const panels = {
    tl: loader.querySelector('.is-tl'), tr: loader.querySelector('.is-tr'),
    bl: loader.querySelector('.is-bl'), br: loader.querySelector('.is-br')
  };

  gsap.set([...blocks.map((b) => b.el), L, ...KE, reg].filter(Boolean), { transformBox: 'fill-box', transformOrigin: '50% 50%' });
  // Start: blocks far out in the corners (in vw/vh, converted to SVG space via the logo's scale)
  const scale = logo.getBoundingClientRect().width / logo.viewBox.baseVal.width || 1;
  blocks.forEach((b) => gsap.set(b.el, {
    x: (b.x / 100) * window.innerWidth / scale,
    y: (b.y / 100) * window.innerHeight / scale,
    rotation: b.r, scale: 2.2
  }));
  gsap.set(L, { xPercent: -160, autoAlpha: 0 });
  gsap.set(KE, { xPercent: 160, autoAlpha: 0 });
  gsap.set(reg, { scale: 0, autoAlpha: 0 });
  gsap.set(pings, { scale: 0.4, y: 20, rotation: (i) => [-8, 6, -4][i] });

  const tl = gsap.timeline({ onComplete: () => { clearTimeout(safety); sessionStorage.setItem(KEY, '1'); finish(); } });

  // 1. Blocks fly in and slam together
  tl.to(blocks.map((b) => b.el), { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.6, ease: 'power4.in', stagger: 0.06 }, 0.15)
    // 2. Impact: the logo squashes and the stage shakes
    .fromTo(logo, { scale: 1 }, { scale: 1.12, duration: 0.09, ease: 'power2.out', yoyo: true, repeat: 1 }, '>-0.02')
    .fromTo(stage, { x: 0 }, { x: 6, duration: 0.05, yoyo: true, repeat: 3, ease: 'none', clearProps: 'x' }, '<')
    // 3. L and KE slide in, ® pops
    .to(L, { xPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.2)' }, '>-0.05')
    .to(KE, { xPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.2)', stagger: 0.05 }, '<')
    .to(reg, { scale: 1, autoAlpha: 1, duration: 0.35, ease: 'back.out(3)' }, '>-0.15')
    // 4. Like-notifications pop around the logo
    .to(pings, { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(2.5)', stagger: 0.1 }, '<-0.1')
    // 5. Hold, then everything blows out
    .to(pings, { autoAlpha: 0, scale: 0.6, duration: 0.25, ease: 'power2.in', stagger: 0.04 }, '+=0.35')
    .to(logo, { scale: 1.25, autoAlpha: 0, duration: 0.35, ease: 'power3.in' }, '<')
    .to(panels.tl, { xPercent: -105, yPercent: -105, rotation: -8, duration: 0.8, ease: 'expo.inOut' }, '<0.1')
    .to(panels.tr, { xPercent: 105, yPercent: -105, rotation: 8, duration: 0.8, ease: 'expo.inOut' }, '<')
    .to(panels.bl, { xPercent: -105, yPercent: 105, rotation: 8, duration: 0.8, ease: 'expo.inOut' }, '<')
    .to(panels.br, { xPercent: 105, yPercent: 105, rotation: -8, duration: 0.8, ease: 'expo.inOut' }, '<');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runLoader);
} else {
  runLoader();
}
