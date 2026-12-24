// A tournament's matches and standings, and where the player is in it.
import { button, h, select } from './dom.js';

const SYSTEMS = [['swiss', 'Swiss'], ['elimination', 'Single elimination'], ['roundRobin', 'Round robin']];

/** The player's match in this round, with its `state`, or null while they have none. */
export function myMatch(forge, lobby) {
  const t = lobby.data.tournament;
  const me = t?.players.findIndex(p => p.player === forge.player.id) ?? -1;
  return me < 0 || t.over ? null : t.matches[t.round - 1]?.find(m => m.players.includes(me)) ?? null;
}

export function tournamentPart(forge, lobby) {
  const t = lobby.data.tournament;
  if (!t) return null;
  const name = i => t.players[i].name;
  const me = lobby.players.find(p => p.id === forge.player.id);
  return h('section', { class: 'panel' },
    h('h2', {}, t.over ? t.champion == null ? 'The tournament was ended' : `${name(t.champion)} won the tournament` : `Round ${t.round} of ${t.rounds}`),
    lobby.state === 'between' && h('p', { class: 'row' }, 'The next round starts when everyone is ready.',
      button(me.ready ? 'Not ready' : 'Ready', () => lobby.ready(!me.ready), { class: 'main' }), lobby.leads && button('Start it now', () => lobby.nextGame())),
    t.matches.toReversed().map((round, i) => h('details', { open: i === 0 }, h('summary', {}, `Round ${t.matches.length - i}`),
      h('ul', { class: 'list' }, round.map(m => h('li', {}, m.players.length === 1
        ? `${name(m.players[0])} has a bye`
        : `${m.players.map(name).join(' against ')}: ${m.wins.join('-')}${m.draws ? `, ${m.draws} drawn` : ''}${m.state === 'over' ? '' : ', playing'}`))))),
    h('table', {},
      h('thead', {}, h('tr', {}, ['', 'Player', 'Deck', 'Points', 'Won', 'Lost', 'Drawn'].map(x => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, t.standings.map(s => h('tr', {}, h('td', {}, s.rank), h('th', { scope: 'row' }, name(s.player), t.players[s.player].left && ' (left)'),
        [t.players[s.player].deck.name, s.points, s.wins, s.losses, s.draws].map(x => h('td', {}, x)))))),
    !t.over && lobby.leads && button('End the tournament', () => { if (confirm('End the tournament for everyone?')) return lobby.endGame(); }));
}

export const tournamentSetup = lobby =>
  select(SYSTEMS, lobby.data.setup.tournament.system, v => lobby.change({ setup: { tournament: { system: v } } }), 'Kind of tournament');
