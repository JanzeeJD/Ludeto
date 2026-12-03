import { h } from './dom.js';

/**
 * Modal dialog. Each action closes the dialog, then runs its onClick.
 * `onDismiss` runs if the dialog is closed without picking an action (Esc / backdrop).
 *
 * showDialog({ title, message, actions: [{ label, primary, onClick }], onDismiss })
 */
export function showDialog({ title, message, body, actions = [{ label: 'OK', primary: true }], onDismiss }) {
  let acted = false;
  const dlg = h(
    'dialog',
    { class: 'dialog' },
    h('h2', null, title),
    message && h('p', null, message),
    body,
    h(
      'div',
      { class: 'dialog-actions' },
      actions.map((a) =>
        h(
          'button',
          {
            type: 'button',
            class: a.primary ? 'btn btn-primary' : 'btn',
            onclick: () => {
              acted = true;
              dlg.close();
              a.onClick?.();
            },
          },
          a.label,
        ),
      ),
    ),
  );
  dlg.addEventListener('click', (e) => e.target === dlg && dlg.close()); // backdrop click
  dlg.addEventListener('close', () => {
    dlg.remove();
    if (!acted) onDismiss?.();
  });
  document.body.append(dlg);
  dlg.showModal();
  dlg.querySelector('.btn-primary, .btn')?.focus();
  return () => dlg.open && dlg.close();
}

/**
 * Segmented control / chip group.
 * options: [{ value, label }]. Returns the element, with `.set(value)` to change selection silently.
 */
export function segmented(options, value, onChange, ariaLabel) {
  let current = value;
  const buttons = options.map((o) =>
    h(
      'button',
      {
        type: 'button',
        class: 'seg-btn',
        'aria-pressed': String(o.value === value),
        onclick: () => {
          if (o.value === current) return;
          el.set(o.value);
          onChange(o.value);
        },
      },
      o.label,
    ),
  );
  const el = h('div', { class: 'seg', role: 'group', 'aria-label': ariaLabel }, buttons);
  el.set = (v) => {
    current = v;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i].value === v)));
  };
  return el;
}

/** Shuffle an array in place (Fisher–Yates) and return it. */
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
