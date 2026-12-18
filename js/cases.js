// ------------------------- Cases (homepage) -------------------------
// Liike custom script for the homepage cases list (CMS: Projecten, filter "Toon op homepage", max 3).
// Webflow structure:
//   section.section_cases
//     Collection List Wrapper.cases_collection [data-cases]
//       Collection List.cases_list
//         Collection Item.cases_item [data-stacking-cards-item]   (background: CMS colour, bound natively in Webflow)
//           .cases_card-top > ... [data-case-count]                       -> "01/03"
//           .cases_stories [data-stacking-cards-img] [data-cases-stories]
//             .cases_story [data-cases-story="left|center|right"]
//
// Also used on other pages (e.g. the culture cards): any [data-cases-stories] wrapper with
// [data-cases-story="left|center|right"] children gets the same pop-in, no [data-cases] needed.
// The case-detail hero ([data-case-hero-stories]) is skipped: case-detail.js animates that one.
// Optional: a [data-cases-message] bubble next to the stories (same parent) pops in last.
//
// 1. Case counter "01/03" based on the number of cases shown.
// 2. The three story cards pop in like a dealt hand of cards: the middle card first,
//    then the side cards fan out from behind it to their tilted resting position.
//    The resting positions live in the Webflow classes; GSAP animates *from* a stacked state
//    and clears its inline styles afterwards, so the layout keeps scaling with rem.

const pad = (n) => String(n).padStart(2, '0');

function applyCaseCount(items) {
  const total = items.length;
  items.forEach((item, i) => {
    const el = item.querySelector('[data-case-count]');
    if (el) el.textContent = `${pad(i + 1)}/${pad(total)}`;
  });
}

// 3. Accessibility: the story link holds only images (CMS alt text can be empty), so it gets a
//    recognisable name from the case heading, e.g. "Bekijk case: EasyToys – Van taboe naar tijdlijn".
function labelCaseLinks(items) {
  items.forEach((item) => {
    const link = item.querySelector('a.cases_stories, a[data-cases-stories]');
    if (!link || link.hasAttribute('aria-label')) return;
    const heading = item.querySelector('.cases_heading, h2, h3');
    const text = heading
      ? [...heading.childNodes].map((n) => n.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' – ')
      : '';
    if (text) link.setAttribute('aria-label', `Bekijk case: ${text}`);
  });
}

function initStoryPopIn() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  document.querySelectorAll('[data-cases-stories]:not([data-case-hero-stories])').forEach((stories) => {
    if (stories.hasAttribute('data-cases-stories-initialized')) return;
    stories.setAttribute('data-cases-stories-initialized', '');
    const center = stories.querySelector('[data-cases-story="center"]');
    const sides = stories.querySelectorAll('[data-cases-story="left"], [data-cases-story="right"]');
    if (!center) return;
    const message = stories.parentElement && stories.parentElement.querySelector(':scope > [data-cases-message]');
    const animated = message ? [center, ...sides, message] : [center, ...sides];

    const tl = gsap.timeline({
      paused: true,
      onComplete: () => gsap.set(animated, { clearProps: 'transform,opacity,visibility' })
    });

    // Middle card pops up from below, slightly tilted, and settles with an overshoot
    tl.from(center, {
      yPercent: 35,
      scale: 0.7,
      rotation: -6,
      autoAlpha: 0,
      duration: 0.75,
      ease: 'back.out(1.6)'
    });

    // Side cards start stacked behind the middle card and are dealt outwards
    tl.from(sides, {
      x: 0,
      y: 0,
      rotation: 0,
      scale: 0.92,
      duration: 0.85,
      ease: 'back.out(1.3)',
      stagger: 0.08
    }, '-=0.4');
    tl.from(sides, { autoAlpha: 0, duration: 0.2, ease: 'none', stagger: 0.08 }, '<');

    // Message bubble pops in last, like a notification landing on top of the cards
    if (message) {
      tl.from(message, {
        y: 24,
        scale: 0.6,
        rotation: '+=8',
        autoAlpha: 0,
        transformOrigin: '0% 100%',
        duration: 0.6,
        ease: 'back.out(2)'
      }, '-=0.35');
    }

    ScrollTrigger.create({
      trigger: stories,
      start: 'top 85%',
      once: true,
      onEnter: () => tl.play()
    });
  });
}

function initCases() {
  document.querySelectorAll('[data-cases]').forEach((wrapper) => {
    if (wrapper.hasAttribute('data-cases-initialized')) return;
    wrapper.setAttribute('data-cases-initialized', '');
    const items = [...wrapper.querySelectorAll('[data-stacking-cards-item]')];
    if (!items.length) return;
    applyCaseCount(items);
    labelCaseLinks(items);
  });
  initStoryPopIn();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCases);
} else {
  initCases();
}
