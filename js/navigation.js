// ------------------------- Navigation -------------------------
// Liike Global / Nav.
// 1) Desktop menu: a white pill slides behind the hovered item and the item turns blue.
//    On mouse leave it returns to the current page's item (Webflow .w--current), or fades out.
//    Webflow: .navigation_menu[data-nav-menu] > .navigation_pill[data-nav-pill] + a[data-nav-link]
// 2) Mobile menu: Centered Scaling Navigation Bar by Osmo (toggle/close/ESC), with Lenis stop/start.

function initNavPill() {
  document.querySelectorAll('[data-nav-menu]').forEach((menu) => {
    const pill = menu.querySelector('[data-nav-pill]');
    const links = [...menu.querySelectorAll('[data-nav-link]')];
    if (!pill || !links.length) return;

    const current = links.find((l) => l.classList.contains('w--current') || l.hasAttribute('aria-current'));
    let onLink = null;

    const moveTo = (link, instant) => {
      if (instant) menu.setAttribute('data-nav-pill-instant', '');
      menu.style.setProperty('--nav-pill-x', link.offsetLeft + 'px');
      menu.style.setProperty('--nav-pill-w', link.offsetWidth + 'px');
      menu.setAttribute('data-nav-pill-visible', '');
      if (onLink && onLink !== link) onLink.removeAttribute('data-nav-pill-on');
      link.setAttribute('data-nav-pill-on', '');
      onLink = link;
      if (instant) requestAnimationFrame(() => requestAnimationFrame(() => menu.removeAttribute('data-nav-pill-instant')));
    };

    const reset = () => {
      if (current) return moveTo(current);
      menu.removeAttribute('data-nav-pill-visible');
      if (onLink) onLink.removeAttribute('data-nav-pill-on');
      onLink = null;
    };

    links.forEach((link) => {
      link.addEventListener('mouseenter', () => {
        // First appearance: jump into place instead of sliding in from the left
        moveTo(link, !menu.hasAttribute('data-nav-pill-visible'));
      });
      link.addEventListener('focus', () => moveTo(link, !menu.hasAttribute('data-nav-pill-visible')));
    });
    menu.addEventListener('mouseleave', reset);
    menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget)) reset(); });

    const place = () => { if (current) moveTo(current, true); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place); else place();
    window.addEventListener('resize', () => { if (onLink) moveTo(onLink, true); });
  });
}

// Light/dark backgrounds: find what sits under the menu bar and switch the text colour.
// Webflow: add data-nav-theme="light" (or "dark") to sections/elements; nearest one wins.
function initNavTheme() {
  const nav = document.querySelector('[data-navigation-status]');
  const menu = document.querySelector('[data-nav-menu]');
  if (!nav || !menu) return;
  let ticking = false;

  const update = () => {
    ticking = false;
    // Desktop: probe under the menu pill. Mobile (menu hidden): probe under the logo of the bar,
    // so the mobile logo turns dark on light backgrounds too (css/navigation.css)
    const probe = menu.getClientRects().length ? menu : document.querySelector('.navigation_mobile-logo');
    if (!probe || !probe.getClientRects().length) return; // offsetParent is null for fixed elements
    const r = probe.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const stack = document.elementsFromPoint(x, y);
    const under = stack.find((el) => !nav.contains(el));
    const themed = under && under.closest('[data-nav-theme]');
    const theme = themed ? themed.getAttribute('data-nav-theme') : 'dark';
    if (nav.getAttribute('data-nav-on') !== theme) nav.setAttribute('data-nav-on', theme);
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  if (window.lenis) window.lenis.on('scroll', request);
  update();
}

function initCenteredScalingNavigationBar() {
  const navigationInnerItems = document.querySelectorAll("[data-navigation-item]")
  
  // Apply CSS transition delay
  navigationInnerItems.forEach((item, index)=> {
      item.style.transitionDelay = `${index * 0.05}s`;
  });

  // Liike: keep aria-expanded in sync and pause Lenis while the menu is open
  const setStatus = (status) => {
    const navStatusEl = document.querySelector('[data-navigation-status]');
    if (!navStatusEl) return;
    navStatusEl.setAttribute('data-navigation-status', status);
    document.querySelectorAll('[data-navigation-toggle="toggle"]').forEach(btn => {
      btn.setAttribute('aria-expanded', status === 'active' ? 'true' : 'false');
      btn.setAttribute('aria-label', status === 'active' ? 'Menu sluiten' : 'Menu openen');
    });
    if (window.lenis) status === 'active' ? window.lenis.stop() : window.lenis.start();
  };
  
  // Toggle Navigation
  document.querySelectorAll('[data-navigation-toggle="toggle"]').forEach(toggleBtn => {
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const navStatusEl = document.querySelector('[data-navigation-status]');
      if (!navStatusEl) return;
      if (navStatusEl.getAttribute('data-navigation-status') === 'not-active') {
        setStatus('active');
      } else {
        setStatus('not-active');
      }
    });
  });

  // Close Navigation
  document.querySelectorAll('[data-navigation-toggle="close"]').forEach(closeBtn => {
    closeBtn.addEventListener('click', () => {
      setStatus('not-active');
    });
  });

  // Liike: close after choosing a menu link (same-page anchors)
  document.querySelectorAll('[data-navigation-item] a').forEach(link => {
    link.addEventListener('click', () => setStatus('not-active'));
  });

  // Key ESC - Close Navigation
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.keyCode === 27) {
      const navStatusEl = document.querySelector('[data-navigation-status]');
      if (!navStatusEl) return;
      if (navStatusEl.getAttribute('data-navigation-status') === 'active') {
        setStatus('not-active');
      }
    }
  });
}

function initNavigation() {
  initNavPill();
  initNavTheme();
  initCenteredScalingNavigationBar();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNavigation);
} else {
  initNavigation();
}
