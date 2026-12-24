// Forge's questions: a form for each kind of answer.
import { button, h } from './dom.js';
import { picture } from './game.js';

/** The form for a question. It goes away when the server says the question is answered. */
export function questionForm(forge, q) {
  const { data } = q;
  const form = h('form', { class: 'question panel', onsubmit: e => e.preventDefault() },
    h('h2', {}, q.message || 'Choose'),
    q.error && h('p', { role: 'alert' }, q.error),
    data.card && h('div', { class: 'cards' }, small(forge, data.card)),
    data.revealed?.length > 0 && h('div', { class: 'cards' }, data.revealed.map(c => small(forge, c))),
    KINDS[q.kind](q, forge));
  return form;
}

const small = (forge, c) => h('span', { class: 'card small', title: [c.name, c.type, c.text].filter(Boolean).join('\n') }, picture(forge, c));

/** An option as Forge describes it: its card and its label. */
const face = (forge, o) => [o.card && small(forge, o.card), h('span', {}, text(o))];
const text = o => o.label ?? o.card?.name ?? o.ability?.text ?? '';

const done = (label, answer, attributes) => button(label, answer, { class: 'main', ...attributes });

/** How many options to show at once. Naming a card offers every card there is. */
const SHOWN = 60;

/** Options to press. `pressed` is their indexes, in the order they were pressed. */
function pressable(forge, q, pressed, changed) {
  const make = (o, i) => h('button', { type: 'button', class: 'option', onclick: () => {
    const at = pressed.indexOf(i);
    if (at >= 0) pressed.splice(at, 1);
    else { if (q.kind === 'choose' && q.max === 1) pressed.length = 0; pressed.push(i); }
    draw();
  } }, face(forge, o));
  const search = q.options.length > SHOWN && h('input', { type: 'search', placeholder: `Search ${q.options.length} options`, 'aria-label': 'Search the options', oninput: () => fill() });
  const list = h('div', { class: 'options' });
  let buttons;
  const fill = () => {
    const words = search ? search.value.toLowerCase() : '';
    const found = q.options.map((_, i) => i).filter(i => pressed.includes(i) || text(q.options[i]).toLowerCase().includes(words));
    // A name that starts with the words comes before one that has them further on.
    if (words) found.sort((a, b) => starts(b, words) - starts(a, words));
    buttons = new Map(found.slice(0, SHOWN).map(i => [i, make(q.options[i], i)]));
    list.replaceChildren(...buttons.values());
    draw();
  };
  const starts = (i, words) => Number(text(q.options[i]).toLowerCase().startsWith(words)) + 2 * Number(pressed.includes(i));
  const draw = () => {
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', pressed.includes(i));
      b.dataset.place = q.kind === 'order' && pressed.includes(i) ? pressed.indexOf(i) + 1 : '';
    });
    changed();
  };
  return { buttons: h('div', {}, search, list), draw: fill };
}

const KINDS = {
  choose(q, forge) {
    const pressed = [];
    const ok = done('Done', () => q.choose(pressed));
    const { buttons, draw } = pressable(forge, q, pressed, () => { ok.disabled = pressed.length < q.min || pressed.length > q.max; });
    draw();
    const { numbers } = q.data;
    const number = numbers && h('input', { type: 'number', min: numbers.min, max: numbers.max, value: numbers.min, 'aria-label': 'A number' });
    return [
      q.data.purpose === 'surveil' && h('p', {}, 'Choose what goes to your graveyard.'),
      q.data.purpose === 'scry' && h('p', {}, 'Choose what goes to the bottom.'),
      h('p', {}, q.min === q.max ? `Choose ${q.min}.` : `Choose ${q.min} to ${q.max}.`),
      buttons, ok,
      number && h('div', { class: 'row' }, number, done('Use this number', () => q.chooseNumber(number.valueAsNumber))),
    ];
  },
  confirm(q) {
    const [yes, no] = q.options;
    return h('div', { class: 'row' }, done(yes?.label ?? 'Yes', () => q.confirm(true)), button(no?.label ?? 'No', () => q.confirm(false)));
  },
  option(q, forge) {
    return h('div', { class: 'options' }, q.options.map((o, i) => button(h('span', {}, face(forge, o)), () => q.pick(i), { class: 'option' })));
  },
  order(q, forge) {
    const pressed = [];
    const ok = done('Done', () => q.order(pressed));
    const { buttons, draw } = pressable(forge, q, pressed, () => { ok.disabled = pressed.length !== q.options.length; });
    draw();
    return [h('p', {}, 'Press them in order, the top one first.'), buttons, h('div', { class: 'row' }, ok, button('As they are', () => q.order(q.options.map((_, i) => i))))];
  },
  assign(q, forge) {
    const inputs = q.options.map(o => h('input', { type: 'number', min: 0, max: o.max ?? q.data.amount, value: 0 }));
    const amounts = () => inputs.map(i => i.valueAsNumber || 0);
    return [
      h('p', {}, `Assign ${q.data.amount} in all.`),
      q.options.map((o, i) => h('label', { class: 'row' }, inputs[i], face(forge, o), o.lethal != null && `(${o.lethal} is lethal)`)),
      h('div', { class: 'row' },
        done('Assign', () => { checkDamage(q, amounts()); q.assign(amounts()); }),
        q.data.maySkip && button('Later', () => q.assign('skip'))),
    ];
  },
  input(q) {
    if (q.options.length) return h('div', { class: 'options' }, q.options.map(o => button(o.label, () => q.input(o.label), { class: 'option' })));
    const answer = h('input', { value: q.data.initial ?? '', type: q.data.numeric ? 'number' : 'text', 'aria-label': 'Your answer' });
    return h('div', { class: 'row' }, answer, done('OK', () => q.input(answer.value)), button('Cancel', () => q.input(null)));
  },
  reveal(q, forge) {
    return [h('div', { class: 'cards' }, q.options.map(o => face(forge, o))), done('OK', () => q.done())];
  },
  sideboard(q) {
    const inputs = q.data.cards.map(c => h('input', { type: 'number', min: 0, max: c.count, value: c.main }));
    const counts = () => inputs.map(i => i.valueAsNumber || 0);
    return [
      h('p', {}, `Your main deck had ${q.data.mainSize} cards. How many of each are in it for the next game?`),
      h('div', { class: 'sideboard' }, q.data.cards.map((c, i) => h('label', { class: 'row' }, inputs[i], `of ${c.count} ${c.name}`))),
      h('div', { class: 'row' }, done('Done', () => q.sideboard(counts())), button('As it was', () => q.answerDefault())),
    ];
  },
};

/** The rules of combat damage that Forge leaves to the client: see `ask` in the protocol. */
function checkDamage(q, amounts) {
  const { rules } = q.data;
  if (rules?.atLeastOne && amounts.some(a => a < 1)) throw new Error('Give each at least 1.');
  if (!rules?.combat || rules.free) return;
  const lethal = amounts.map((a, i) => a >= (q.options[i].lethal ?? 0));
  const last = amounts.length - 1;
  if (rules.defender && amounts[last] > 0 && !lethal.slice(0, last).every(Boolean)) throw new Error('Every blocker needs lethal damage first.');
  if (rules.ordered) amounts.forEach((a, i) => {
    if (a > 0 && !lethal.slice(0, i).every(Boolean)) throw new Error('Each needs lethal damage before the next gets any.');
  });
}
