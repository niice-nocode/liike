// ------------------------- Page transition: "LIIKE" stamp -------------------------
// Liike: on a forward page navigation, a "LIIKE" stamp is placed on the page right before the
// browser takes its snapshot, so it can be slammed onto the swiping card (css/page-transition.css).
// Not on back navigations (those swipe left, no like) and not for reduced motion.
// The "back" direction itself is set by a small inline script in the site <head>.

function isBackNavigation(e) {
  const nav = window.navigation;
  const entry = e.activation && e.activation.entry;
  if (!nav || !entry || !nav.currentEntry) return false;
  return e.activation.navigationType === 'traverse' && entry.index < nav.currentEntry.index;
}

function addStamp() {
  const stamp = document.createElement('div');
  stamp.className = 'page-transition_stamp';
  stamp.setAttribute('aria-hidden', 'true');
  stamp.textContent = 'Liike';
  // Same heavy display font as the labels on the site
  const source = document.querySelector('.cases_tag, .button_text, .cases_stat-value');
  if (source) stamp.style.fontFamily = getComputedStyle(source).fontFamily;
  document.body.appendChild(stamp);
}

window.addEventListener('pageswap', (e) => {
  if (!e.viewTransition) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (isBackNavigation(e)) return;
  addStamp();
});

// When the page is restored from the back/forward cache, remove a leftover stamp
window.addEventListener('pageshow', (e) => {
  if (e.persisted) document.querySelectorAll('.page-transition_stamp').forEach((el) => el.remove());
});
