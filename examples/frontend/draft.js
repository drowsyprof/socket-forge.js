// A draft: picking cards from packs, and making the deck afterwards.
import { attempt, button, h, select, show } from './dom.js';
import { picture } from './game.js';
import { chat } from './lobby.js';

const LANDS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];

export function draftScreen({ forge, listen }) {
  const { lobby } = forge;
  const top = h('header'), pack = h('div', { class: 'cards' }), picked = h('div', { class: 'cards' });
  const seconds = h('strong', { role: 'timer' });
  show(h('div', { class: 'wide' }, top, pack, h('h2', {}, 'Your picks'), picked), chat(lobby, listen));

  let until = null;
  const draw = () => {
    const d = lobby.draft;
    if (!d) { top.replaceChildren(h('p', {}, 'Opening the packs...')); return; }
    until = d.seconds == null ? null : Date.now() + d.seconds * 1000;
    top.replaceChildren(
      h('h1', {}, d.product ?? 'Draft'),
      h('p', { class: 'row' }, `Pack ${d.round} of ${d.rounds}, pick ${d.pick}. Packs go to the ${d.pass}.`, seconds, button('Leave', leave), lobby.leads && button('End the draft', end)),
      h('p', {}, d.pack.length ? 'Pick a card.' : 'Waiting for the next pack.'));
    pack.replaceChildren(...d.pack.map((c, i) => cardButton(forge, c, () => lobby.pick(i))));
    picked.replaceChildren(...d.picked.Sideboard.toReversed().map(c => h('span', { class: 'card small', title: c.name }, picture(forge, c), c.count > 1 && h('span', { class: 'size' }, c.count))));
    clock();
  };
  const clock = () => { seconds.textContent = until == null ? '' : `${Math.max(0, Math.round((until - Date.now()) / 1000))} s`; };
  const leave = () => { if (confirm("Leave the draft? Forge's AI takes your seat.")) return lobby.leave(); };
  const end = () => { if (confirm('End the draft for everyone?')) return lobby.endGame(); };
  const timer = setInterval(clock, 500);
  listen({ on: () => () => clearInterval(timer) });
  listen(lobby, 'draftPack', draw);
  draw();
}

const cardButton = (forge, c, onclick) => button(picture(forge, c), onclick, { class: 'card', title: c.name, 'aria-label': c.name });

/** The deck from a draft: a click on a card moves it between the deck and the rest. */
export function draftedDeck(forge, lobby) {
  const { drafted } = lobby;
  if (!drafted) return [h('p', {}, "You didn't draft here, so you have no deck for this.")];
  const main = new Map(), rest = new Map(), key = c => `${c.name}|${c.set}|${c.art}`;
  const move = (c, to, n = 1) => {
    const have = to.get(key(c));
    to.set(key(c), { card: c, count: (have?.count ?? 0) + n });
    if (to.get(key(c)).count <= 0) to.delete(key(c));
  };
  drafted.sections.Main.forEach(c => move(c, main, c.count));
  drafted.sections.Sideboard.forEach(c => move(c, rest, c.count));
  let commander = drafted.sections.Commander[0]?.name ?? '';

  const count = h('strong'), deckCards = h('div', { class: 'cards' }), restCards = h('div', { class: 'cards' });
  const row = (from, to) => [...from.values()].sort((a, b) => a.card.mv - b.card.mv || a.card.name.localeCompare(b.card.name)).map(({ card, count }) =>
    h('span', { class: 'slot' }, h('button', {
      type: 'button', class: 'card small', title: card.name, 'aria-label': `${count} ${card.name}`,
      onclick: () => { move(card, from, -1); if (to && !LANDS.includes(card.name)) move(card, to); draw(); },
    }, picture(forge, card), h('span', { class: 'size' }, count))));
  const draw = () => {
    count.textContent = `${[...main.values()].reduce((n, c) => n + c.count, 0)} cards (at least ${drafted.mainMin})`;
    deckCards.replaceChildren(...row(main, rest));
    restCards.replaceChildren(...row(rest, main));
  };
  draw();
  const lines = cards => [...cards.values()].map(({ card, count }) => ({ name: card.name, set: card.set, art: card.art, count }));
  return [
    h('h2', {}, 'Your drafted deck'),
    drafted.problem && h('p', { role: 'alert' }, drafted.problem),
    drafted.commanders && select([['', 'No commander'], ...drafted.commanders.map(c => [c.name, c.name])], commander, v => { commander = v; }, 'Commander'),
    h('p', { class: 'row' }, count, 'Click a card to take it out or put it in. Add a land:', LANDS.map(name => button(name, () => { move({ name, mv: 0 }, main); draw(); }))),
    deckCards,
    button('Use this deck', () => lobby.chooseDeck({ name: drafted.name, sections: { Main: lines(main), ...(commander ? { Commander: [{ name: commander, count: 1 }] } : {}) } }), { class: 'main' }),
    h('h2', {}, 'Not in the deck'),
    restCards,
  ];
}

/** Where the cards come from, for the leader. */
export function draftSetup(forge, lobby) {
  const { draft } = lobby.data.setup;
  const what = h('span', {}, '...');
  if (draft.pool === 'Full') what.replaceChildren();
  else attempt(async () => {
    const choices = await forge.request('draftChoices');
    const names = (draft.pool === 'Block' ? choices.blocks : choices.cubes).map(b => b.name);
    what.replaceChildren(select(names.map(n => [n, n]), draft.product, v => lobby.change({ setup: { draft: { pool: draft.pool, product: v } } }), 'What to draft'));
  });
  return [
    select([['Full', 'All cards'], ['Block', 'A set or block'], ['Custom', "One of Forge's cubes"]], draft.pool, async pool => {
      if (pool === 'Full') { await lobby.change({ setup: { draft: { pool } } }); return; }
      const choices = await forge.request('draftChoices');
      await lobby.change({ setup: { draft: { pool, product: (pool === 'Block' ? choices.blocks : choices.cubes)[0].name } } });
    }, 'Cards to draft'),
    what,
  ];
}
