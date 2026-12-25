/* ===== TOOLTIP.JS: Glossary term popup (hover, focus, tap) ===== */
(function () {
  'use strict';

  let glossary = {};
  let popup = null;
  let hideTimer = null;
  let pinnedEl = null;   // term opened by tap / keyboard

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function createPopup() {
    popup = document.createElement('div');
    popup.className = 'tooltip-popup';
    popup.id = 'term-tooltip';
    popup.setAttribute('role', 'tooltip');
    document.body.appendChild(popup);
  }

  function place(x, y) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const w = popup.offsetWidth || 280;
    const h = popup.offsetHeight || 80;
    const left = Math.max(8, Math.min(x + 12, W - w - 8));
    let top = y + 20;
    if (top + h > H - 8) top = Math.max(8, y - h - 12);   // flip above near the bottom edge
    popup.style.left = left + 'px';
    popup.style.top = top + 'px';
  }

  function showPopup(term, x, y) {
    const entry = glossary[term];
    if (!entry) return false;

    popup.innerHTML = `
      <div class="tooltip-en">${esc(entry.en || term)}</div>
      <div class="tooltip-def">${esc(entry.def)}</div>
    `;
    place(x, y);
    popup.classList.add('show');
    return true;
  }

  function showFor(el) {
    const r = el.getBoundingClientRect();
    clearTimeout(hideTimer);
    if (showPopup(el.dataset.term, r.left, r.bottom - 12)) {
      pinnedEl = el;
      el.setAttribute('aria-describedby', 'term-tooltip');
    }
  }

  function hideNow() {
    clearTimeout(hideTimer);
    popup?.classList.remove('show');
    if (pinnedEl) { pinnedEl.removeAttribute('aria-describedby'); pinnedEl = null; }
  }

  function hidePopup() {
    if (pinnedEl) return;
    hideTimer = setTimeout(() => {
      popup?.classList.remove('show');
    }, 120);
  }

  async function loadGlossary() {
    try {
      // Resolve relative to root
      const base = document.querySelector('meta[name="base-url"]')?.content || '/';
      const res = await fetch(base + 'assets/data/glossary.json');
      const data = await res.json();
      data.forEach(item => { glossary[item.term] = item; });
    } catch {
      // Glossary unavailable - tooltips just won't show
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    createPopup();
    await loadGlossary();

    document.querySelectorAll('[data-term]').forEach(el => {
      const term = el.dataset.term;
      if (!glossary[term]) return;   // no definition: don't promise one

      el.tabIndex = 0;
      el.setAttribute('role', 'button');

      el.addEventListener('mouseenter', e => {
        if (pinnedEl) return;
        clearTimeout(hideTimer);
        showPopup(term, e.clientX, e.clientY);
      });

      el.addEventListener('mousemove', e => {
        if (pinnedEl) return;
        place(e.clientX, e.clientY);
      });

      el.addEventListener('mouseleave', hidePopup);

      // Touch + keyboard
      el.addEventListener('click', e => {
        e.stopPropagation();
        if (pinnedEl === el) hideNow(); else { hideNow(); showFor(el); }
      });
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (pinnedEl === el) hideNow(); else { hideNow(); showFor(el); }
        }
      });
      el.addEventListener('blur', hideNow);
    });

    document.addEventListener('click', () => { if (pinnedEl) hideNow(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hideNow(); });
    window.addEventListener('scroll', () => { if (pinnedEl) hideNow(); }, { passive: true });

    popup.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    popup.addEventListener('mouseleave', hidePopup);
  });
})();
