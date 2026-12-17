// ------------------------- Progressive blur: fade out at the footer -------------------------
// The blur is fixed at the bottom of the screen inside Global / Nav, so it always sits above the page
// (raising the footer's z-index can't beat it: the footer lives inside Dark Stage's own stacking layer).
// When the bottom row of the footer (Privacy / Cookies / Niice) scrolls into view, the blur fades out,
// so those links stay sharp; scrolling back up brings it back.

function initBlurFooterFade() {
  const blur = document.querySelector('.progressive-blur');
  const target = document.querySelector('.footer_bottom') || document.querySelector('.footer_component');
  if (!blur || !target || !('IntersectionObserver' in window)) return;

  new IntersectionObserver(([entry]) => {
    document.documentElement.toggleAttribute('data-blur-off', entry.isIntersecting);
  }, { rootMargin: '0px 0px 0px 0px' }).observe(target);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBlurFooterFade);
} else {
  initBlurFooterFade();
}
