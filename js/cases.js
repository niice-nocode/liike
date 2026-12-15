// ------------------------- Cases (homepage) -------------------------
// Liike custom script for the homepage cases list (CMS: Projecten, filter "Toon op homepage", max 3).
// Stacking is based on Osmo "Stacking Cards Parallax", rebuilt as a pinned stack so every case
// stays in view long enough to read the stats, and the label above the list stays attached
// (the whole section is pinned).
//
// Webflow structure:
//   section.section_cases
//     .cases_tag-wrap > h2.cases_tag
//     Collection List Wrapper.cases_collection [data-cases]
//       Collection List.cases_list
//         Collection Item.cases_item [data-stacking-cards-item]     (background: CMS colour, bound in Webflow)
//           .cases_card-top > ... [data-case-count]                  -> "01/03"
//           .cases_stories [data-stacking-cards-img] [data-cases-stories]
//             .cases_story [data-cases-story="left|center|right"]
//           .cases_stats [data-cases-stats] > ... [data-odometer-element]   (CMS text, e.g. 320.230.102)
//
// 1. Case counter "01/03".
// 2. Pinned stack: the list pins, each next case slides up over the previous one, with a hold
//    in between. The covered case shrinks a little and its stories tilt away (Osmo parallax feel).
// 3. Story cards pop in like a dealt hand: middle card first, then the side cards fan out.
// 4. Stats count up from 0 (Osmo Number Odometer, programmatic update) when their case is in view.
// Without JS or with reduced motion the cases simply sit below each other (CSS fallback).

const pad = (n) => String(n).padStart(2, '0');
const HOLD = 0.7;   // scroll "time" a case stays fully in view (relative to one slide = 1)
const SLIDE = 1;    // scroll "time" for the next case to slide over

function applyCaseCount(items) {
  const total = items.length;
  items.forEach((item, i) => {
    const el = item.querySelector('[data-case-count]');
    if (el) el.textContent = `${pad(i + 1)}/${pad(total)}`;
  });
}

// ---------- Stats (odometer) ----------
function prepareStats(item) {
  item.querySelectorAll('[data-odometer-element]').forEach((el) => {
    const target = el.textContent.trim();
    el.setAttribute('data-odometer-target', target);
    const prefix = (target.match(/^\D*/) || [''])[0];
    const suffix = (target.match(/\D*$/) || [''])[0];
    el.textContent = /\d/.test(target) ? `${prefix}0${suffix}` : target;
  });
}

function whenOdometerReady(cb) {
  if (typeof window.liikeUpdateOdometer === 'function') return cb(window.liikeUpdateOdometer);
  document.addEventListener('odometer:ready', () => cb(window.liikeUpdateOdometer), { once: true });
}

function playStats(item) {
  if (item.hasAttribute('data-cases-stats-played')) return;
  item.setAttribute('data-cases-stats-played', '');
  whenOdometerReady((update) => {
    item.querySelectorAll('[data-odometer-element]').forEach((el, i) => {
      const target = el.getAttribute('data-odometer-target');
      if (!target) return;
      gsap.delayedCall(i * 0.1, () => update(el, target, { duration: 2 }));
    });
  });
}

// ---------- Story cards pop-in ----------
function buildPopIn(item) {
  const stories = item.querySelector('[data-cases-stories]');
  if (!stories) return null;
  const center = stories.querySelector('[data-cases-story="center"]');
  const sides = stories.querySelectorAll('[data-cases-story="left"], [data-cases-story="right"]');
  if (!center) return null;

  const tl = gsap.timeline({
    paused: true,
    onComplete: () => gsap.set([center, ...sides], { clearProps: 'transform,opacity,visibility' })
  });

  // Middle card pops up from below, slightly tilted, and settles with an overshoot
  tl.from(center, { yPercent: 35, scale: 0.7, rotation: -6, autoAlpha: 0, duration: 0.75, ease: 'back.out(1.6)' });
  // Side cards start stacked behind the middle card and are dealt outwards
  tl.from(sides, { x: 0, y: 0, rotation: 0, scale: 0.92, duration: 0.85, ease: 'back.out(1.3)', stagger: 0.08 }, '-=0.4');
  tl.from(sides, { autoAlpha: 0, duration: 0.2, ease: 'none', stagger: 0.08 }, '<');
  return tl;
}

// ---------- Init ----------
function initCases() {
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-cases]').forEach((wrapper) => {
    if (wrapper.hasAttribute('data-cases-initialized')) return;
    wrapper.setAttribute('data-cases-initialized', '');

    const list = wrapper.querySelector('.cases_list') || wrapper;
    const items = [...wrapper.querySelectorAll('[data-stacking-cards-item]')];
    if (!items.length) return;
    applyCaseCount(items);
    if (!hasGsap || reduceMotion) return; // stats keep their final CMS value, cards stay in the flow

    gsap.registerPlugin(ScrollTrigger);
    items.forEach(prepareStats);
    const popIns = items.map(buildPopIn);
    const playItem = (i) => {
      const pop = popIns[i];
      if (pop && !pop.isActive() && pop.progress() === 0) pop.play();
      playStats(items[i]);
    };

    // First case: start as soon as it comes into view
    ScrollTrigger.create({
      trigger: items[0],
      start: 'top 70%',
      once: true,
      onEnter: () => playItem(0)
    });

    if (items.length < 2) return;

    // Stack mode: cards 2..n are laid on top of card 1 (see css/cases.css)
    list.setAttribute('data-cases-stack', '');
    const rest = items.slice(1);
    gsap.set(rest, { yPercent: 101 });

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.to({}, { duration: HOLD }); // hold on case 1

    rest.forEach((card, idx) => {
      const i = idx + 1;
      const prev = items[i - 1];
      const prevStories = prev.querySelector('[data-stacking-cards-img]');
      const at = tl.duration();

      tl.to(card, { yPercent: 0, duration: SLIDE }, at)
        .to(prev, { scale: 0.94, transformOrigin: '50% 0%', duration: SLIDE }, at);
      if (prevStories) tl.to(prevStories, { rotate: -5, yPercent: -25, duration: SLIDE }, at);

      // Pop-in and counter start while the case slides in, so they're running when it lands
      tl.call(() => playItem(i), null, at + SLIDE * 0.45);
      tl.to({}, { duration: HOLD }); // hold on this case
    });

    // Pin the whole section (label + cases) so the label always stays attached to the stack.
    // Desktop: pinned at the top. Mobile (short cases): pinned in the middle of the screen.
    // Taller than the screen: pinned bottom-aligned so the stats stay visible.
    const pinTarget = wrapper.closest('section') || list;
    const pinStart = () => {
      if (pinTarget.offsetHeight > window.innerHeight) return 'bottom bottom';
      return window.innerWidth < 768 ? 'center center' : 'top top';
    };

    ScrollTrigger.create({
      animation: tl,
      trigger: pinTarget,
      pin: pinTarget,
      start: pinStart,
      end: () => `+=${tl.duration() * list.offsetHeight * 0.85}`,
      pinSpacing: true,
      scrub: 0.4,
      invalidateOnRefresh: true
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCases);
} else {
  initCases();
}
