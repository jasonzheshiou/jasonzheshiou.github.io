/* Progressive enhancement only: keep one film playing and let the owner choose the featured clip. */
(() => {
  'use strict';
  const videos = Array.from(document.querySelectorAll('.reverse-04 video'));
  videos.forEach((video) => {
    video.addEventListener('play', () => {
      videos.forEach((other) => {
        if (other !== video) other.pause();
      });
    });
  });

  const grid = document.querySelector('.reverse-04 .creative-grid');
  if (!grid) return;
  const cards = Array.from(grid.querySelectorAll('.creative-card'));
  const storageKey = 'reverse04-featured-creative';
  const titleOf = (card) => card.dataset.creativeTitle || card.querySelector('h3')?.textContent.trim() || '';
  const durationOf = (card) => card.dataset.creativeDuration || '';

  const setFeatured = (card, persist) => {
    if (!card || !cards.includes(card)) return;
    if (grid.firstElementChild !== card) grid.insertBefore(card, grid.firstElementChild);
    const ordered = Array.from(grid.querySelectorAll('.creative-card'));
    ordered.forEach((item, index) => {
      const active = item === card;
      item.classList.toggle('is-featured', active);
      item.dataset.featured = String(active);
      const button = item.querySelector('[data-feature-button]');
      if (button) {
        button.hidden = false;
        button.setAttribute('aria-pressed', String(active));
        button.textContent = active ? 'Featured' : 'Feature';
        button.setAttribute('aria-label', active ? `${titleOf(item)} is the featured film` : `Feature ${titleOf(item)}`);
      }
      const kicker = item.querySelector('.reference-copy > .kicker');
      const duration = durationOf(item);
      if (kicker && duration) kicker.textContent = `creative ${String(index + 1).padStart(2, '0')} · ${duration}`;
    });
    if (persist) {
      try { localStorage.setItem(storageKey, titleOf(card)); } catch (e) { /* this visit only */ }
    }
  };

  let initial = cards[0];
  try {
    const saved = localStorage.getItem(storageKey);
    const match = cards.find((card) => titleOf(card) === saved);
    if (match) initial = match;
  } catch (e) { /* use the default feature */ }
  setFeatured(initial, false);
  cards.forEach((card) => {
    const button = card.querySelector('[data-feature-button]');
    if (button) button.addEventListener('click', () => setFeatured(card, true));
  });
})();

/* LinkedIn: four proportional columns reduce embed height without changing the source order. */
(() => {
  'use strict';
  const grid = document.querySelector('.reverse-04 .linkedin-grid');
  if (!grid || grid.classList.contains('linkedin-masonry')) return;
  const cards = Array.from(grid.children).filter((child) => child.classList.contains('linkedin-card'));
  if (cards.length < 2) return;
  const columnCount = 4;
  const columns = Array.from({ length: columnCount }, (_, index) => {
    const column = document.createElement('div');
    column.className = 'linkedin-column';
    column.dataset.linkedinColumn = String(index + 1);
    return column;
  });
  cards.forEach((card, index) => {
    card.style.order = String(index + 1);
    columns[index % columnCount].appendChild(card);
  });
  columns.forEach((column) => grid.appendChild(column));
  grid.classList.add('linkedin-masonry');
  grid.dataset.linkedinColumns = String(columnCount);
})();

/* Section chips: keep the fixed masthead offset and enhance the active anchor. */
(() => {
  'use strict';
  const nav = document.querySelector('.reverse-04 .section-chips');
  if (!nav) return;
  const header = document.querySelector('.reverse-04 .nhead');
  const setMastheadOffset = () => {
    if (header) document.documentElement.style.setProperty('--masthead-height', `${Math.round(header.getBoundingClientRect().height)}px`);
  };
  setMastheadOffset();
  window.addEventListener('resize', setMastheadOffset, { passive: true });
  window.addEventListener('load', setMastheadOffset, { once: true });

  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const sections = links.map((link) => {
    const section = document.getElementById(link.getAttribute('href').slice(1));
    return section ? { link, section } : null;
  }).filter(Boolean);
  if (!sections.length) return;
  const scroller = nav.querySelector('.shell');

  const revealActive = (activeLink) => {
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
    const linkRect = activeLink.getBoundingClientRect();
    const shellRect = scroller.getBoundingClientRect();
    if (linkRect.left < shellRect.left) scroller.scrollLeft -= shellRect.left - linkRect.left + 8;
    else if (linkRect.right > shellRect.right) scroller.scrollLeft += linkRect.right - shellRect.right + 8;
  };
  const setActive = (id) => {
    let activeLink = null;
    links.forEach((link) => {
      const active = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
        activeLink = link;
      } else link.removeAttribute('aria-current');
    });
    if (activeLink) revealActive(activeLink);
  };
  sections.forEach(({ link, section }) => link.addEventListener('click', () => setActive(section.id)));

  let frame = 0;
  const update = () => {
    frame = 0;
    const marker = nav.getBoundingClientRect().bottom + 100;
    let current = sections[0].section;
    sections.forEach(({ section }) => {
      if (section.getBoundingClientRect().top <= marker) current = section;
    });
    setActive(current.id);
  };
  const requestUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  update();
})();
