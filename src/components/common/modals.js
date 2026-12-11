
<!-- ===================== REUSABLE MODAL ===================== -->
const Modal = (() => {
  let activeEl = null; // element focused before opening, to restore later

  const getFocusable = (modal) =>
    modal.querySelectorAll(
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
    );

  function open(id) {

    const modal = document.getElementById(id);
    if (!modal) return console.warn(`Modal "${id}" not found`);

    activeEl = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';        // scroll lock

    // Init any tabs inside THIS modal (idempotent — safe on every open)
    if (typeof Tabs !== 'undefined') Tabs.init(modal);

    // next frame so the transition actually animates
    requestAnimationFrame(() => modal.classList.add('is-open'));

    const focusable = getFocusable(modal);
    if (focusable.length) focusable[0].focus();
  }

  function close(id, clearModalForm=true) {
    if (clearModalForm) {
      // console.log(id)
      // console.log('clearModalForm', clearModalForm);
      clearForm(id);

      // delete if openModal segment is exit
      const url = new URL(window.location.href);
      url.searchParams.delete('OpenModal');
      window.history.replaceState({}, '', url);
    }

    // if (clearModalForm && typeof clearForm === 'function' && id === 'demo-modal') {
    //   clearForm();
    // }

    const modal = id ? document.getElementById(id) : document.querySelector('.modal.is-open');
    if (!modal) return;

    modal.classList.remove('is-open');
    document.body.style.overflow = '';

    const onDone = () => {
      modal.hidden = true;
      modal.removeEventListener('transitionend', onDone);

      // Reset tabs inside this modal back to their original tab
      if (typeof Tabs !== 'undefined') {
        modal.querySelectorAll('[data-tabs]').forEach(group => {
          const original = group.querySelector('[data-tab][data-active]')
            || group.querySelector('[data-tab]');
          if (original) Tabs.select(group, original.dataset.tab);
        });
      }

    };
    modal.addEventListener('transitionend', onDone);

    if (activeEl) { activeEl.focus(); activeEl = null; }  // restore focus
  }

  function confirm(id) {
    return new Promise((resolve) => {
      const modal = document.getElementById(id);
      if (!modal) { resolve(false); return console.warn(`Modal "${id}" not found`); }

      const confirmBtn = modal.querySelector('[data-modal-confirm]');
      // exclude the confirm button so it can never be treated as cancel
      const cancelEls  = modal.querySelectorAll(
        '[data-modal-close]:not([data-modal-confirm]), [data-modal-cancel]:not([data-modal-confirm])'
      );

      if (!confirmBtn) {
        console.warn(`Modal "${id}": no [data-modal-confirm] button found — add it to your confirm button.`);
      }

      const cleanup = (result) => {
        confirmBtn?.removeEventListener('click', onConfirm);
        cancelEls.forEach(el => el.removeEventListener('click', onCancel));
        close(id);
        resolve(result);
      };

      const onConfirm = () => cleanup(true);
      const onCancel  = () => cleanup(false);

      confirmBtn?.addEventListener('click', onConfirm);
      cancelEls.forEach(el => el.addEventListener('click', onCancel));

      open(id);
    });
  }

  // --- Global event wiring (runs once) ---

  // Open / close via data attributes — no per-modal JS needed
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-modal-open]');
    if (opener) { open(opener.getAttribute('data-modal-open')); return; }
    if (e.target.closest('[data-modal-close]')) close();
  });

  // ESC closes the top-most open modal
  document.addEventListener('keydown', (e) => {
    const modal = document.querySelector('.modal.is-open');
    if (!modal) return;

    if (e.key === 'Escape') { close(); return; }

    // Focus trap
    if (e.key === 'Tab') {
      const f = getFocusable(modal);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  return { open, close, confirm };
})();

