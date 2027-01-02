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

/* LinkedIn: independent columns remove row-height gaps without changing the source order. */
(() => {
  'use strict';
  const grid = document.querySelector('.reverse-04 .linkedin-grid');
  if (!grid || grid.classList.contains('linkedin-masonry')) return;
  const cards = Array.from(grid.children).filter((child) => child.classList.contains('linkedin-card'));
  if (cards.length < 2) return;
  const columns = [0, 1].map((index) => {
    const column = document.createElement('div');
    column.className = 'linkedin-column';
    column.dataset.linkedinColumn = String(index + 1);
    return column;
  });
  cards.forEach((card, index) => {
    card.style.order = String(index + 1);
    columns[index % 2].appendChild(card);
  });
  columns.forEach((column) => grid.appendChild(column));
  grid.classList.add('linkedin-masonry');
})();
