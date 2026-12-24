// The saved games, and stepping through one.
import { attempt, button, h, show } from './dom.js';
import { boardPart } from './game.js';

const PART = 20;

export function savedScreen({ forge }, back) {
  const list = h('ul', { class: 'list' }, h('li', {}, 'Reading the saved games...'));
  show(h('h1', {}, 'Saved games'), button('Back', back), list);
  attempt(async () => {
    const { games } = await forge.request('listSavedGames');
    list.replaceChildren(...games.map(g => h('li', { class: 'row' },
      h('strong', {}, g.seats.map(s => s.name).join(' against ')),
      h('span', {}, `${new Date(g.started).toLocaleString()}, ${g.result.draw ? 'a draw' : `${g.result.winner ?? 'nobody'} won`} in turn ${g.result.turn}`),
      button('Look', () => replay(forge, g.game, () => savedScreen({ forge }, back))),
      forge.admin && button('Delete', async () => { if (confirm('Delete this game for good?')) { await forge.request('deleteSavedGame', { game: g.game }); savedScreen({ forge }, back); } }))));
    if (!games.length) list.append(h('li', {}, 'No saved games that you played.'));
  });
}

async function replay(forge, game, back) {
  const { info, log } = await forge.request('getSavedGame', { game });
  const parts = new Map();
  // The boards come in parts, each asked for when someone gets there.
  const boardAt = async i => {
    const from = i - i % PART;
    if (!parts.has(from)) parts.set(from, forge.request('getBoards', { game, from, count: PART }));
    return (await parts.get(from)).boards[i - from];
  };
  const board = h('div', { class: 'board' }), where = h('p'), lines = h('ol', { class: 'log' });
  const slider = h('input', { type: 'range', min: 0, max: info.boards - 1, value: 0, 'aria-label': 'Board', oninput: () => go(Number(slider.value)) });
  let at = 0;
  const go = i => attempt(async () => {
    at = Math.max(0, Math.min(info.boards - 1, i));
    slider.value = at;
    const now = at, b = await boardAt(at);
    if (now !== at) return;
    board.replaceChildren(...boardPart(forge, b));
    where.textContent = `Board ${at + 1} of ${info.boards}, turn ${b.turn}, ${(b.phase ?? 'starting').toLowerCase().replaceAll('_', ' ')}`;
    lines.replaceChildren(...log.slice(0, b.logLength).slice(-40).map(l => h('li', {}, l)));
    lines.scrollTop = lines.scrollHeight;
  });
  show(h('div', { class: 'game' }, board, h('aside', {},
    h('div', { class: 'panel' }, h('h2', {}, info.seats.map(s => `${s.name} (${s.deck})`).join('\nagainst ')), where, slider,
      h('div', { class: 'row' }, button('Back', () => go(at - 1)), button('Next', () => go(at + 1), { class: 'main' }), button('Close', back)), lines))));
  await go(0);
}
