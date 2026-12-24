// The few helpers that the screens draw with.

/** Makes an element: h('button', { onclick }, 'Pass'). Attributes that are null or false are left out. */
export function h(tag, attributes = {}, ...children) {
  const e = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value == null || value === false) continue;
    if (name.startsWith('on') || name === 'value') e[name] = value;
    else e.setAttribute(name, value === true ? '' : value);
  }
  e.append(...children.flat(Infinity).filter(c => c != null && c !== false));
  return e;
}

/** A button. While what it does goes on, it can't be pressed again. An error shows as a toast. */
export const button = (label, onclick, attributes = {}) => h('button', {
  type: 'button', ...attributes,
  onclick: async e => {
    const b = e.currentTarget;
    b.disabled = true;
    await attempt(onclick);
    b.disabled = !!attributes.disabled;
  },
}, label);

export const select = (options, value, onchange, label) =>
  h('select', { 'aria-label': label, onchange: e => attempt(() => onchange(e.target.value)) },
    options.map(([v, text]) => h('option', { value: v, selected: v === value }, text)));

/** Shows a screen in place of the last one. */
export function show(...children) { document.getElementById('screen').replaceChildren(...children); }

let hiding;
export function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(hiding);
  hiding = setTimeout(() => { t.hidden = true; }, 5000);
}

/** Does something, and shows what went wrong if it fails. */
export async function attempt(what) {
  try { await what(); } catch (e) { toast(e.message); }
}
