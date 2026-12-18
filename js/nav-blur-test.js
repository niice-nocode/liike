// ------------------------- TEMP: iOS nav blur test (remove when a variant is chosen) -------------------------
// Open any page with ?navblur=1..5 to try a way of building the mobile bar's glass on iOS Safari.
// The choice is kept for the session (?navblur=0 clears it). Variants in css/nav-blur-test.css.
//   5 = a separate fixed glass layer outside the bar, kept on the bar's spot every frame.

function initNavBlurTest() {
  let v = null;
  try {
    const q = new URLSearchParams(location.search).get('navblur');
    if (q !== null) sessionStorage.setItem('liike-navblur', q);
    v = sessionStorage.getItem('liike-navblur');
  } catch (e) { /* storage blocked */ }
  if (!v || v === '0') return;
  document.documentElement.setAttribute('data-navblur', v);
  if (v !== '5') return;

  const bar = document.querySelector('.navigation_mobile-bg');
  const host = document.querySelector('.navigation_component');
  if (!bar || !host) return;
  const glass = document.createElement('div');
  glass.className = 'navigation_glass';
  glass.setAttribute('aria-hidden', 'true');
  host.insertBefore(glass, document.querySelector('.navigation_mobile'));

  let last = '';
  const sync = () => {
    const r = bar.getBoundingClientRect();
    const key = `${r.left}|${r.top}|${r.width}|${r.height}`;
    if (key !== last) {
      last = key;
      glass.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(bar).borderTopLeftRadius};display:${r.width ? 'block' : 'none'}`;
    }
    requestAnimationFrame(sync);
  };
  sync();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNavBlurTest);
else initNavBlurTest();
