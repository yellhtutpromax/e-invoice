/* ===== tabs.js — nested-safe + modal-safe =====
 * Fixes:
 *  1. Nested [data-tabs] groups: each group only controls its OWN
 *     tabs/panels (never a nested group's).
 *  2. Tabs inside hidden containers (modals): a ResizeObserver
 *     repositions the indicator automatically the moment the group
 *     becomes visible. No reinit/refresh calls needed anywhere.
 */
const Tabs = (() => {
  const seen = new WeakSet();

  /* ── Scoped lookups: only elements belonging to THIS group ── */
  const ownTabs = (group) =>
    [...group.querySelectorAll('[data-tab]')].filter(
      (t) => t.closest('[data-tabs]') === group
    );

  const ownPanels = (group) =>
    [...group.querySelectorAll('[data-panel]')].filter(
      (p) => p.closest('[data-tabs]') === group
    );

  const ownIndicator = (group) =>
    [...group.querySelectorAll('[data-tab-indicator]')].find(
      (i) => i.closest('[data-tabs]') === group
    );

  const activeTab = (group) =>
    ownTabs(group).find((t) => t.getAttribute('aria-selected') === 'true');

  const isVisible = (el) => el.offsetWidth > 0 || el.offsetHeight > 0;

  function initGroup(group) {
    if (seen.has(group)) return;
    seen.add(group);

    const list = group.querySelector('[data-tab-list]');
    const tabs = ownTabs(group);
    const panels = ownPanels(group);
    if (!tabs.length) return;

    list && list.setAttribute('role', 'tablist');
    tabs.forEach((tab) => {
      if (tab.tagName === 'BUTTON') tab.type = 'button';
      const key = tab.dataset.tab;
      const panel = panels.find((p) => p.dataset.panel === key);
      const uid = key + '-' + Math.random().toString(36).slice(2, 7);
      tab.setAttribute('role', 'tab');
      tab.id ||= 'tab-' + uid;
      if (panel) {
        panel.setAttribute('role', 'tabpanel');
        panel.id ||= 'panel-' + uid;
        panel.setAttribute('aria-labelledby', tab.id);
        panel.setAttribute('tabindex', '0');
        tab.setAttribute('aria-controls', panel.id);
      }
    });

    const initial = tabs.find((t) => t.hasAttribute('data-active')) || tabs[0];
    activate(group, initial, { animate: false });

    /* Click — scoped: ignore clicks that belong to a nested group */
    list &&
    list.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-tab]');
      if (!tab || !list.contains(tab)) return;
      if (tab.closest('[data-tabs]') !== group) return; // nested group's tab
      e.preventDefault();
      activate(group, tab);
    });

    /* Keyboard — recompute own tabs live (rows may change) */
    list &&
    list.addEventListener('keydown', (e) => {
      const t = ownTabs(group);
      const cur = document.activeElement.closest('[data-tab]');
      if (!cur || cur.closest('[data-tabs]') !== group) return;
      const i = t.indexOf(cur);
      let next;
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown': next = t[(i + 1) % t.length]; break;
        case 'ArrowLeft':
        case 'ArrowUp':   next = t[(i - 1 + t.length) % t.length]; break;
        case 'Home':      next = t[0]; break;
        case 'End':       next = t[t.length - 1]; break;
        default: return;
      }
      e.preventDefault();
      next.focus();
      activate(group, next);
    });

    /* ── Auto-reposition when the group becomes visible (modal open) ──
       While hidden, offsetWidth is 0 and the indicator can't be measured.
       The observer fires when layout changes from 0 → real size. */
    if ('ResizeObserver' in window) {
      let lastWidth = group.offsetWidth;
      const ro = new ResizeObserver(() => {
        const w = group.offsetWidth;
        if (w > 0 && lastWidth === 0) {
          // just became visible → snap indicator into place (no animation)
          const active = activeTab(group) || initial;
          moveIndicator(group, active, false);
        }
        lastWidth = w;
      });
      ro.observe(group);
    }
  }

  function activate(group, tab, { animate = true } = {}) {
    const tabs = ownTabs(group);
    const panels = ownPanels(group);
    const key = tab.dataset.tab;

    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      t.dataset.state = on ? 'active' : 'inactive';
    });
    panels.forEach((p) => {
      const on = p.dataset.panel === key;
      p.hidden = !on;
      p.dataset.state = on ? 'active' : 'inactive';
    });

    // Only measure if actually visible; if hidden (modal closed),
    // the ResizeObserver will position it on open.
    if (isVisible(group)) moveIndicator(group, tab, animate);

    group.dispatchEvent(new CustomEvent('tab:change', { detail: { key }, bubbles: true }));
  }

  function moveIndicator(group, tab, animate = true) {
    const ind = ownIndicator(group); // scoped: never a nested group's indicator
    if (!ind) return;
    const paint = () => {
      const block = ind.dataset.tabIndicator === 'block';
      ind.style.width = tab.offsetWidth + 'px';
      if (block) {
        ind.style.height = tab.offsetHeight + 'px';
        ind.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
      } else {
        ind.style.transform = `translateX(${tab.offsetLeft}px)`;
      }
    };
    if (animate) return paint();
    const prev = ind.style.transition;
    ind.style.transition = 'none';
    paint();
    requestAnimationFrame(() => (ind.style.transition = prev));
  }

  function repositionAll() {
    document.querySelectorAll('[data-tabs]').forEach((group) => {
      if (!isVisible(group)) return; // skip hidden (e.g. closed modal)
      const active = activeTab(group);
      if (active) moveIndicator(group, active, false);
    });
  }

  function select(group, key) {
    const tab = ownTabs(group).find((t) => t.dataset.tab === key);
    if (tab) activate(group, tab);
  }

  function init(root = document) {
    root.querySelectorAll('[data-tabs]').forEach(initGroup);
  }

  let raf;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(repositionAll);
  });
  document.fonts && document.fonts.ready.then(repositionAll);

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => init());
  else init();

  return { init, select };
})();
