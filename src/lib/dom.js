/**
 * Tiny element builder: h('button', { class: 'btn', onclick: fn }, 'Label')
 * - `class` sets className, `style` accepts an object, `on*` functions become listeners
 * - `true` sets a boolean attribute, `null`/`false` skips it
 * - children may be strings, numbers, nodes, or (nested) arrays
 */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}
