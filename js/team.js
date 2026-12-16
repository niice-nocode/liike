// ------------------------- Team -------------------------
// Liike: the CMS list holds the whole team; show a random selection (data-team-max, default 4)
// and put the number of other team members in the button label ("+8").
// data-team-max="alles" (or "all") shows the whole team in CMS order.
// Webflow: section[data-team][data-team-max="4"] > ... > [data-team-item] (Collection Item)
//          the button inside the section is Global / Button with "Toon label" on (.button_label).

function initTeam() {
  document.querySelectorAll('[data-team]').forEach((section) => {
    const items = Array.from(section.querySelectorAll('[data-team-item]'));
    const maxAttr = (section.getAttribute('data-team-max') || '').trim().toLowerCase();
    const showAll = maxAttr === 'alles' || maxAttr === 'all';
    const max = showAll ? items.length : parseInt(maxAttr, 10) || 4;

    if (items.length && !showAll) {
      const list = items[0].parentElement;
      // Fisher-Yates shuffle
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      items.forEach((item, i) => {
        if (i < max) list.appendChild(item);
        else item.remove();
      });
    }

    const rest = Math.max(items.length - max, 0);
    const label = section.querySelector('.button_label');
    if (label) {
      if (rest > 0) label.textContent = '+' + rest;
      else label.style.display = 'none';
    }

    section.setAttribute('data-team-ready', '');
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTeam);
} else {
  initTeam();
}
