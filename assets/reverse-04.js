(() => {
  'use strict';
  const root = document.querySelector('[data-reverse-root]');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('[data-reverse-tab]'));
  const panels = Array.from(root.querySelectorAll('[data-reverse-panel]'));
  if (!tabs.length || tabs.length !== panels.length) return;
  const pauseMedia = (container) => container.querySelectorAll('video').forEach((video) => video.pause());
  root.classList.add('reverse-ready');

  function activateCategory(nextIndex, focusTab = false) {
    const index = (nextIndex + tabs.length) % tabs.length;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
      if (!selected) pauseMedia(panels[i]);
    });
    if (focusTab) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateCategory(index));
    tab.addEventListener('keydown', (event) => {
      let next;
      if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = index + 1;
      if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = index - 1;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      activateCategory(next, true);
    });
  });

  function initItems(panel) {
    const itemRoot = panel.querySelector('[data-reverse-items]');
    const stage = panel.querySelector('[data-reverse-stage]');
    const slides = Array.from(panel.querySelectorAll('[data-reverse-item]'));
    const links = Array.from(panel.querySelectorAll('[data-reverse-to]'));
    const controls = panel.querySelector('[data-reverse-controls]');
    const previous = panel.querySelector('[data-reverse-prev]');
    const nextButton = panel.querySelector('[data-reverse-next]');
    const status = panel.querySelector('[data-reverse-status]');
    if (!itemRoot || !stage || slides.length < 2 || links.length !== slides.length || !controls || !previous || !nextButton || !status) return;
    let index = 0;
    let pointerStart = null;
    controls.hidden = false;
    status.hidden = false;

    function activate(nextIndex, focusLink = false) {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const selected = i === index;
        slide.hidden = !selected;
        if (!selected) pauseMedia(slide);
      });
      links.forEach((link, i) => {
        if (i === index) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      status.textContent = `${index + 1} of ${slides.length} · ${slides[index].dataset.title || `item ${index + 1}`}`;
      if (focusLink) links[index].focus();
    }

    links.forEach((link, i) => link.addEventListener('click', (event) => {
      event.preventDefault();
      activate(i);
    }));
    previous.addEventListener('click', () => activate(index - 1));
    nextButton.addEventListener('click', () => activate(index + 1));
    panel.querySelector('[data-reverse-list]').addEventListener('keydown', (event) => {
      const current = links.indexOf(document.activeElement);
      if (current < 0) return;
      let next;
      if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = current + 1;
      if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = current - 1;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = links.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      activate(next, true);
    });
    itemRoot.addEventListener('keydown', (event) => {
      if (event.target.closest?.('[data-reverse-list], video, a, input, summary')) return;
      if (!event.target.closest?.('[data-reverse-controls], [data-reverse-stage]')) return;
      let next;
      if (event.key === 'ArrowRight') next = index + 1;
      if (event.key === 'ArrowLeft') next = index - 1;
      if (next === undefined) return;
      event.preventDefault();
      activate(next);
    });
    stage.addEventListener('pointerdown', (event) => {
      if (event.target.closest?.('button, a, input, summary')) return;
      pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
      if (stage.setPointerCapture) {
        try { stage.setPointerCapture(event.pointerId); } catch (_) { /* enhancement only */ }
      }
    });
    stage.addEventListener('dragstart', (event) => event.preventDefault());
    stage.addEventListener('pointerup', (event) => {
      if (!pointerStart || pointerStart.id !== event.pointerId) return;
      const dx = event.clientX - pointerStart.x;
      const dy = event.clientY - pointerStart.y;
      if (stage.hasPointerCapture?.(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      pointerStart = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        event.preventDefault();
        activate(index + (dx < 0 ? 1 : -1));
      }
    });
    stage.addEventListener('pointercancel', (event) => {
      if (stage.hasPointerCapture?.(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      pointerStart = null;
    });
    activate(0);
  }

  panels.forEach(initItems);
  activateCategory(0);
})();
