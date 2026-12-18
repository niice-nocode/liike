// ------------------------- Heart Rain (Emoji Rain Effect) - Osmo Supply -------------------------
// Used on the "Stuur een DM" buttons: hovering (mouse) or tapping (touch) lets it rain hearts.
// Triggers: the DM button in the nav (.navigation_dm) and any element with [data-heart-rain]
// (add that attribute to another button, e.g. in the footer, to give it the same effect).
// Hearts: Webflow assets heart-1..4.avif, styled in css/heart-rain.css (.single-rain-emoji-image-heart-N).

let emojiAnimationRunning = false;

function initEmojiRain(emojiTypes, emojiContainer) {
  if (emojiAnimationRunning) return;

  emojiAnimationRunning = true;

  const emojiContainerHeight = emojiContainer.offsetHeight;
  const emojiQuantity = 60;

  const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const createEmojiElement = () => {
    const emojiScale = Math.random() * 0.6 + 0.4;
    const emojiRotate = getRandomInt(1, 5);
    const emojiDelay = 0.001 * getRandomInt(0, 1250);
    const emojiSpeed = getRandomInt(500, 1500) * 0.001;
    const emojiPosition = `${getRandomInt(0, 10)}0%`;
    const emojiClass = `single-rain-emoji-image-${emojiTypes[Math.floor(Math.random() * emojiTypes.length)]}`;

    const singleEmoji = document.createElement("div");
    singleEmoji.className = "single-rain-emoji append";
    singleEmoji.style.left = emojiPosition;

    const singleEmojiChild = document.createElement("div");
    singleEmojiChild.className = emojiClass;
    singleEmoji.appendChild(singleEmojiChild);

    gsap.fromTo(
      singleEmoji,
      { y: emojiContainerHeight, xPercent: -50, rotate: 0.001, scale: emojiScale },
      { y: "-100%", xPercent: -50, rotate: 0.001, delay: emojiDelay, ease: "Power1.easeIn", duration: emojiSpeed }
    );

    gsap.fromTo(
      singleEmojiChild,
      { xPercent: -25, rotate: emojiRotate },
      { xPercent: 25, rotate: -emojiRotate, ease: "Power1.easeInOut", delay: emojiDelay, duration: 0.8, repeat: -1, yoyo: true }
    );

    emojiContainer.appendChild(singleEmoji);
  };

  Array.from({ length: emojiQuantity }).forEach(createEmojiElement);

  setTimeout(() => {
    emojiContainer.querySelectorAll(".single-rain-emoji.append").forEach(el => el.remove());
    emojiAnimationRunning = false;
  }, 2750);
}

// ------------------------- Liike init wrapper -------------------------
// Everything above is Osmo's code as delivered (its click starter is replaced by this wrapper):
//  - the rain container is created once in <body> (no Designer element needed on every page);
//  - mouse: rains on hover; touch: rains on tap, then follows the link after a short moment;
//  - skipped with prefers-reduced-motion; the heart images are preloaded when the browser is idle.
const HEART_TYPES = ['heart-1', 'heart-2', 'heart-3', 'heart-4'];
const HEART_TRIGGERS = '.navigation_dm a, [data-heart-rain]';

function getHeartContainer() {
  let box = document.querySelector('[data-emoji-rain-container]');
  if (!box) {
    box = document.createElement('div');
    box.className = 'emoji-rain-container';
    box.setAttribute('data-emoji-rain-container', '');
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
  }
  return box;
}

function preloadHearts() {
  const probe = document.createElement('div');
  probe.style.display = 'none';
  HEART_TYPES.forEach((t) => {
    const el = document.createElement('div');
    el.className = `single-rain-emoji-image-${t}`;
    probe.appendChild(el);
  });
  document.body.appendChild(probe);
  HEART_TYPES.forEach((t, i) => {
    const bg = getComputedStyle(probe.children[i]).backgroundImage.match(/url\(["']?([^"')]+)/);
    if (bg) new Image().src = bg[1];
  });
  probe.remove();
}

function initHeartRain() {
  if (typeof window.gsap === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const triggers = [...document.querySelectorAll(HEART_TRIGGERS)];
  if (!triggers.length) return;

  const rain = () => initEmojiRain(HEART_TYPES, getHeartContainer());
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  triggers.forEach((trigger) => {
    if (fine) {
      trigger.addEventListener('mouseenter', rain);
      return;
    }
    trigger.addEventListener('click', (e) => {
      rain();
      const href = trigger.getAttribute('href') || '';
      const samePageOnly = !href || href.startsWith('#');
      if (samePageOnly || trigger.target === '_blank' || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      setTimeout(() => { window.location.href = trigger.href; }, 900);
    });
  });

  (window.requestIdleCallback || ((cb) => setTimeout(cb, 2000)))(preloadHearts);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeartRain);
} else {
  initHeartRain();
}
