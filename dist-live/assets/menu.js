/* เมนูแบ่งหมวด (15 Dec 2026) ร่างโดย gpt ตรวจโดย Claude: จอ ≥1024 กางทุกหมวด · Esc ปิดแล้วคืนโฟกัส · Tab วนในแผง · คลิกนอกแผงปิด */
(function () {
  'use strict';

  function init() {
    const menu = document.querySelector('details.menu[data-menu]');
    if (!menu) return;

    const toggle = menu.querySelector('summary.menu-toggle');
    const panel = menu.querySelector('.menu-panel');
    const cats = menu.querySelectorAll('details.menu-cat');
    const mq = window.matchMedia('(min-width: 1024px)');

    function syncCategories() {
      cats.forEach(cat => {
        cat.open = mq.matches || cat.getAttribute('data-open-default') === '1';
        // จอคอม: หัวหมวดเป็นแค่ป้าย กดไม่ได้ จึงไม่ให้ Tab หยุด
        const s = cat.querySelector('summary');
        if (s) { if (mq.matches) s.setAttribute('tabindex', '-1'); else s.removeAttribute('tabindex'); }
      });
    }

    cats.forEach(cat => {
      const summary = cat.querySelector('summary');
      if (summary) {
        summary.addEventListener('click', e => {
          if (mq.matches) e.preventDefault();
        });
      }
    });

    syncCategories();
    if (mq.addEventListener) mq.addEventListener('change', syncCategories);
    else mq.addListener(syncCategories);

    function closeMenu(restoreFocus) {
      menu.removeAttribute('open');
      if (restoreFocus && toggle) toggle.focus();
    }

    function syncMenu() {
      if (toggle) toggle.setAttribute('aria-expanded', String(menu.open));
      if (!menu.open || mq.matches || !panel) return;

      const current = panel.querySelector('a[aria-current]:not([aria-current="false"])');
      if (current && current.scrollIntoView) {
        current.scrollIntoView({ block: 'nearest' });
      }
    }

    menu.addEventListener('toggle', syncMenu);
    syncMenu();

    document.addEventListener('keydown', e => {
      if (!menu.open) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
        return;
      }

      if (e.key !== 'Tab') return;

      const items = toggle ? [toggle] : [];
      if (panel) {
        panel.querySelectorAll('a[href], button, summary').forEach(el => {
          if (el.offsetParent !== null && !el.disabled && el.tabIndex >= 0 &&
              getComputedStyle(el).visibility === 'visible') {
            items.push(el);
          }
        });
      }

      if (!items.length) return;
      const index = items.indexOf(document.activeElement);
      const last = items.length - 1;

      if (index === -1 || (e.shiftKey ? index === 0 : index === last)) {
        e.preventDefault();
        items[e.shiftKey ? last : 0].focus();
      }
    });

    document.addEventListener('click', e => {
      if (!menu.open) return;
      if (!menu.contains(e.target)) closeMenu(false);
      else if (e.target.closest('[data-menu-close]')) closeMenu(true);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
