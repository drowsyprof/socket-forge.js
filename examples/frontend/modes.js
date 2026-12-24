// The modes that the server's extensions add: choosing one, its options, and what its program tells and
// asks the player. Nothing here is made for one mode, so it shows any of them, plainly.
import { button, h, select } from './dom.js';
import { MODES } from './lobbies.js';

/** What this frontend can show a player (`hello.supports`). A mode that needs more isn't offered. */
export const SUPPORTS = ['notes', 'questions', 'status'];

/** An extension's mode by its id, or undefined for one of Forge's. */
export const added = (forge, id) => (forge.welcome.modes ?? []).find(m => m.id === id);

/** Every mode to choose from, as [id, name]. */
export const allModes = forge => [...MODES, ...(forge.welcome.modes ?? []).filter(m => (m.playersNeed ?? []).every(n => SUPPORTS.includes(n))).map(m => [m.id, m.name])];

/** The kind of deck a mode is played with, as the deck list knows them. */
export const deckMode = (forge, id) => added(forge, id)?.base ?? id;

/** The server's extensions, for its admin. A program can be started again after a change to it. */
export function extensionList({ forge, listen }) {
  const list = h('ul', { class: 'list' });
  const draw = ({ extensions }) => list.replaceChildren(...extensions.map(e => h('li', { class: 'row' },
    h('strong', {}, e.name), h('span', {}, [e.version, ...e.modes, e.program && `its program is ${e.program}`].filter(Boolean).join(', ')),
    e.program && button('Restart', () => forge.request('restartExtension', { extension: e.id })))));
  listen(forge, 'extensions', draw);
  forge.request('listExtensions').then(draw, () => {});
  return h('details', {}, h('summary', {}, 'Extensions'), list);
}

/** The mode's options, for the leader to change and the others to read. */
export function modeOptions(forge, lobby) {
  const mode = added(forge, lobby.data.setup.mode), chosen = lobby.data.setup.options ?? {};
  if (!mode) return null;
  const shown = (mode.options ?? []).filter(o => Object.entries(o.when ?? {}).every(([id, value]) => chosen[id] === value));
  return h('fieldset', { class: 'panel options', disabled: !lobby.leads || lobby.state !== 'setup' },
    h('legend', {}, mode.name), mode.description && h('p', {}, mode.description),
    shown.map(o => optionField(o, chosen[o.id], value => lobby.change({ setup: { options: { ...chosen, [o.id]: value } } }))));
}

function optionField(o, value, change) {
  if (o.kind === 'choice') return h('label', {}, o.label, select(o.choices.map(c => [c.id, c.label]), value, change, o.label));
  if (o.kind === 'yesNo') return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: value, onchange: e => change(e.target.checked) }), o.label);
  if (o.kind === 'number') return h('label', {}, o.label, h('input', { type: 'number', min: o.min, max: o.max, value, onchange: e => change(Number(e.target.value)) }));
  if (o.kind === 'text') return h('label', {}, o.label, h('textarea', { rows: 3, value, onchange: e => change(e.target.value) }));
  // A deck is chosen by its id and a set by its code. A real frontend would list them.
  return h('label', {}, o.label, h('input', { value: typeof value === 'string' ? value : value.name ?? 'A deck', onchange: e => change(e.target.value) }));
}

/** What the mode's program shows this player now: its status line, its notes and its questions. */
export const modeNotes = lobby => [
  lobby.status && h('p', { class: 'panel', role: 'status' }, lobby.status.text),
  ...lobby.notes.map(n => h('div', { class: 'panel note' }, h('strong', {}, n.title), n.text && h('p', {}, n.text))),
  ...lobby.questions.map(q => question(lobby, q)),
].filter(Boolean);

function question(lobby, q) {
  const chosen = [];
  const answer = button('Done', () => lobby.answer(q.id, chosen), { class: 'main' });
  const count = h('span', {}, `Chosen: 0 of ${q.min === q.max ? q.min : `${q.min} to ${q.max}`}`);
  const choice = c => h('button', { type: 'button', 'aria-pressed': 'false', onclick: e => {
    if (q.max === 1 && q.min === 1) { lobby.answer(q.id, [c.id]); return; }
    const at = chosen.indexOf(c.id);
    if (at >= 0) chosen.splice(at, 1); else if (chosen.length < q.max) chosen.push(c.id);
    e.currentTarget.setAttribute('aria-pressed', String(chosen.includes(c.id)));
    count.textContent = `Chosen: ${chosen.length} of ${q.min === q.max ? q.min : `${q.min} to ${q.max}`}`;
  } }, c.label);
  return h('div', { class: 'panel' }, h('strong', {}, q.title), q.text && h('p', {}, q.text),
    h('div', { class: 'row' }, q.choices.map(choice)), q.max > 1 && h('div', { class: 'row' }, count, answer));
}
