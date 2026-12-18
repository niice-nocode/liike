// ------------------------- Hero title: fit to width -------------------------
// The hero title (.hero_title, used on the homepage, contact and other heroes) has its size set in
// Webflow (6rem on mobile). Any line that would run past the screen edge shrinks the whole title just
// enough to fit, so it works for every text length and screen width. Short titles keep their size.
// Measured per line incl. the marker overhang (.hero_title-bg sticks out 0.16em left and right).

const SAFE_MARGIN_REM = 1.25; // breathing room to the screen edge, each side

function fitHeroTitle(title) {
  title.style.fontSize = '';
  const lines = [...title.querySelectorAll('.hero_title-line')];
  if (!lines.length) return;
  const fs = parseFloat(getComputedStyle(title).fontSize);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  // The title's own wrapper shrinks to the text, so measure against the screen (and the section)
  const section = title.closest('section') || document.documentElement;
  const available = Math.min(section.clientWidth, document.documentElement.clientWidth) - 2 * SAFE_MARGIN_REM * rem;
  const widest = Math.max(...lines.map((l) => l.offsetWidth)) + 0.32 * fs;
  if (widest > available) title.style.fontSize = `${(fs * available) / widest}px`;
}

function initHeroTitleFit() {
  const titles = [...document.querySelectorAll('.hero_title')];
  if (!titles.length) return;
  const run = () => titles.forEach(fitHeroTitle);
  run();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  let frame = null;
  window.addEventListener('resize', () => {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(run);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeroTitleFit);
} else {
  initHeroTitleFit();
}
