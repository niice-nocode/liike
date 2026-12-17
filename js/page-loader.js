// ------------------------- Page loader (homepage, first visit) -------------------------
// Osmo "Dropping Cards Loading Animation", Liike version:
// - the cards are social stories built from the hero photos (progress bars, avatar + @liike, likes)
// - every card gets a double-tap heart just before it drops
// - logo = the Liike nav logo, the hero ([data-hero-rings]) is the Osmo "header" that settles in
// The Osmo timeline below is kept as delivered (CustomEase "osmo"); the markup is generated here.
// Only on the homepage, once per browser session (sessionStorage); ?loader replays it.
// The inline script in the site head sets html[data-loader] before first paint.
// Skipped with prefers-reduced-motion. A safety timeout removes it no matter what.

const SEEN_KEY = 'liike-loader-seen';
const CARD_COUNT = 5;
const LIKES = ['12,4K', '8.921', '3.207', '27,1K', '1.204'];
const HEART = '<svg viewBox="0 0 24 22" fill="currentColor" aria-hidden="true"><path d="M12 21.6 10.3 20C4.2 14.5 0 10.8 0 6.3 0 2.7 2.8 0 6.4 0c2 0 4 .9 5.6 2.4C13.6.9 15.6 0 17.6 0 21.2 0 24 2.7 24 6.3c0 4.5-4.2 8.2-10.3 13.7L12 21.6Z"/></svg>';

function finish() {
  const root = document.documentElement;
  root.removeAttribute('data-loader');
  root.removeAttribute('data-loader-ready');
  document.querySelector('[data-loading-container]')?.remove();
  if (window.lenis) window.lenis.start();
}

async function getLogoSvg() {
  const el = document.querySelector('svg.navigation_logo, img.navigation_logo');
  if (!el) return '';
  if (el.tagName.toLowerCase() === 'svg') return el.outerHTML;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1500);
  try {
    return await (await fetch(el.currentSrc || el.src, { signal: ctrl.signal })).text();
  } catch (e) {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function buildLoader(logoSvg) {
  const photos = [...document.querySelectorAll('[data-hero-rings] img')]
    .map((img) => img.currentSrc || img.src)
    .filter((src, i, all) => src && all.indexOf(src) === i)
    .slice(0, CARD_COUNT);

  const cards = photos.map((src, i) => `
    <div data-loading-card="" class="loading-screen__card">
      <img src="${src}" alt="" class="cover-image">
      <div class="loading-card__shade"></div>
      <div class="loading-card__bars">${[0, 1, 2].map((b) => `<span class="${b <= i % 3 ? 'is-done' : ''}"></span>`).join('')}</div>
      <div class="loading-card__head"><span class="loading-card__avatar"></span>liike <span class="loading-card__time">${i + 1}u</span></div>
      <div class="loading-card__like">♥ ${LIKES[i % LIKES.length]}</div>
      <div class="loading-card__heart" data-loading-heart="">${HEART}</div>
    </div>`).join('');

  const container = document.createElement('div');
  container.setAttribute('data-loading-container', '');
  container.setAttribute('aria-hidden', 'true');
  container.className = 'loading-container';
  container.innerHTML = `
    <div class="loading-screen">
      <div data-loading-background="" class="loading-screen__background"></div>
      <div data-loading-logo="" class="loading-screen__logo">${logoSvg}</div>
      <div data-loading-cards-list="" class="loading-screen__list">${cards}</div>
    </div>`;

  const svg = container.querySelector('.loading-screen__logo svg');
  if (svg) ['width', 'height', 'preserveAspectRatio', 'style', 'class'].forEach((a) => svg.removeAttribute(a));
  document.body.appendChild(container);
  document.documentElement.setAttribute('data-loader-ready', '');
  return container;
}

// ---- Osmo: Dropping Cards Loading Animation (timeline as delivered; container passed in,
//      header = the Liike hero, + the double-tap hearts and the finish callback) ----
function initDroppingCardsLoadingAnimation(container, onComplete) {
  const cardsList = gsap.utils.toArray(container.querySelectorAll("[data-loading-cards-list]"));
  const cards = gsap.utils.toArray(container.querySelectorAll("[data-loading-card]"));
  const background = container.querySelectorAll("[data-loading-background]");
  const logo = container.querySelectorAll("[data-loading-logo]");
  const header = document.querySelectorAll("[data-hero-rings]");

  const scaleDecrease = 0.1;
  const yOffset = -7.5;
  const totalFallStagger = 0.75;
  const deckMoveDuration = 1;
  const rotationPattern = [-10, 10, -15, 10, 20];
  const xPattern = [-5, 7.5, 10, 5, -10];

  const has = (items) => items.length;
  const patternValue = (pattern, index) => pattern[index % pattern.length];

  function getStack(index, total) {
    const reverseIndex = total - 1 - index;
    return {
      scale: 1 - (reverseIndex * scaleDecrease),
      yPercent: reverseIndex * yOffset
    };
  }

  function stackProp(prop, total) {
    return (index) => getStack(index, total)[prop];
  }

  function getFallY(card) {
    const containerRect = container.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    return (containerRect.bottom - cardRect.top) + cardRect.height;
  }

  const tl = gsap.timeline({ onComplete });

  if (has(cardsList)) {
    tl.fromTo(cardsList, {
      opacity: 0
    }, {
      opacity: 1,
      duration: 0.3,
    }, 0.5);
  }

  if (has(cards)) {
    tl.fromTo(cards, {
      rotate: 0.001,
      scale: 0.5,
      yPercent: 0,
    }, {
      rotate: 0.001,
      scale: stackProp("scale", cards.length),
      yPercent: stackProp("yPercent", cards.length),
      stagger: -0.05,
      duration: 1.5,
      ease: "elastic.out(1,0.7)",
    }, "<");

    const fallCards = cards.slice().reverse();
    const fallStagger = totalFallStagger / Math.max(cards.length - 1, 1);
    const fallStart = tl.duration();

    fallCards.forEach((card, fallIndex) => {
      const remainingCards = cards.slice(0, cards.indexOf(card));
      const fallTime = fallStart + (fallIndex * fallStagger);

      // Liike: double-tap like right before the card drops
      const heart = card.querySelector("[data-loading-heart]");
      if (heart) {
        tl.fromTo(heart, { scale: 0.2, autoAlpha: 0, rotate: -12 },
          { scale: 1, autoAlpha: 1, rotate: 0, duration: 0.35, ease: "back.out(3)" }, Math.max(fallTime - 0.3, 0));
      }

      if (has(remainingCards)) {
        tl.to(remainingCards, {
          scale: stackProp("scale", remainingCards.length),
          yPercent: stackProp("yPercent", remainingCards.length),
          duration: deckMoveDuration,
          ease: "sine.inOut",
        }, fallTime);
      }

      tl.to(card, {
        y: () => getFallY(card),
        xPercent: patternValue(xPattern, fallIndex),
        rotate: patternValue(rotationPattern, fallIndex),
        duration: 0.8,
        ease: "power4.in"
      }, fallTime);
    });
  }

  if (has(background)) {
    tl.to(background, {
      rotate: 0.001,
      yPercent: 100,
      duration: 1.5,
      ease: "osmo",
    }, "-=0.6");
  }

  if (has(header)) {
    tl.from(header, {
      rotate: 0.001,
      yPercent: -25,
      scale: 1.1,
      duration: 1.5,
      ease: "osmo",
      clearProps: "transform"
    }, "<");
  }

  if (has(logo)) {
    tl.to(logo, {
      rotate: 0.001,
      yPercent: 100,
      opacity: 0,
      duration: 0.8,
      ease: "power4.in"
    }, "<-=1.5");
  }

  return tl;
}

async function runLoader() {
  const root = document.documentElement;
  if (!root.hasAttribute('data-loader')) return;
  const safety = setTimeout(finish, 8000);

  if (typeof window.gsap === 'undefined') { finish(); return; }
  if (typeof window.CustomEase !== 'undefined') {
    gsap.registerPlugin(CustomEase);
    CustomEase.create("osmo", "M0,0 C0.625,0.05 0,1 1,1");
  }
  if (window.lenis) window.lenis.stop();

  const container = buildLoader(await getLogoSvg());
  if (!container.querySelector('[data-loading-card]')) { clearTimeout(safety); finish(); return; }

  initDroppingCardsLoadingAnimation(container, () => {
    clearTimeout(safety);
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
    finish();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runLoader);
} else {
  runLoader();
}
