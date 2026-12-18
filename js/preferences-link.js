// ------------------------- Cookie preferences link (nnconsent) -------------------------
// Named preferences-link.js on purpose: blockers block files named like cookie-consent.js.
// The floating cookie button is hidden (css/content.css). Instead, any link to #cookie-voorkeuren
// (for example a Global / Button with link "#cookie-voorkeuren") opens the consent banner again.
// nnconsent's widget.js loads async and exposes window.NoNonsenseCookieConsent.

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href$="#cookie-voorkeuren"]');
  if (!link) return;
  e.preventDefault();
  const cc = window.NoNonsenseCookieConsent;
  if (cc && typeof cc.show === 'function') cc.show();
});
