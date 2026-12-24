// A lobby while nobody plays: seats, decks and chat. Its leader also arranges it and starts.
import { attempt, button, h, select, show } from './dom.js';
import { draftSetup, draftedDeck } from './draft.js';
import { KINDS, modeName } from './lobbies.js';
import { added, allModes, deckMode, modeNotes, modeOptions } from './modes.js';
import { tournamentPart, tournamentSetup } from './tournament.js';

export function lobbyScreen({ forge, listen }) {
  const { lobby } = forge;
  const top = h('section'), decks = h('section', { class: 'panel' });
  const notes = h('div');
  show(top, notes, decks, chat(lobby, listen));
  const drawNotes = () => notes.replaceChildren(...modeNotes(lobby));
  listen(lobby, 'modeNotes', drawNotes);
  listen(lobby, 'changed', drawNotes);
  drawNotes();

  let shown;
  const draw = () => {
    const { kind, mode } = lobby.data.setup;
    top.replaceChildren(...[header(forge, lobby), tournamentPart(forge, lobby), lobby.state === 'setup' && modeOptions(forge, lobby), lobby.state === 'setup' && seats(forge, lobby)].filter(Boolean));
    // Drawn anew only for another mode, so a decklist being typed stays.
    const now = lobby.state !== 'setup' || kind === 'draft' || added(forge, mode)?.dealsDecks ? 'none' : lobby.data.drafted ? 'drafted' : mode;
    if (shown === now) return;
    shown = now;
    decks.hidden = now === 'none';
    if (now === 'none') return;
    if (now === 'drafted') { decks.replaceChildren(...draftedDeck(forge, lobby).filter(Boolean)); return; }
    decks.replaceChildren('Reading the decks...');
    attempt(async () => {
      const chooser = await deckChooser(forge, lobby, deckMode(forge, mode));
      // The leader may have changed the setup meanwhile.
      if (shown === now) decks.replaceChildren(...chooser);
    });
  };
  listen(lobby, 'changed', draw);
  listen(lobby, 'draftedDeck', () => { shown = null; draw(); });
  draw();
}

function header(forge, lobby) {
  const { setup } = lobby.data;
  return h('header', {},
    h('h1', {}, lobby.name),
    h('p', { class: 'row' }, 'Invite code ', h('code', {}, lobby.code), button('Leave', () => lobby.leave())),
    lobby.leads && lobby.state === 'setup'
      ? h('div', { class: 'row' },
        select(KINDS, setup.kind, v => lobby.change({ setup: { kind: v } }), 'What to play'),
        setup.kind === 'tournament' && tournamentSetup(lobby),
        setup.kind === 'draft' ? draftSetup(forge, lobby) : select(lobby.data.drafted ? [[setup.mode, modeName(setup.mode, forge)], ...allModes(forge)] : allModes(forge), setup.mode, v => lobby.change({ setup: { mode: v } }), 'Mode'),
        setup.kind !== 'draft' && !added(forge, setup.mode)?.oneGame && select([['1', 'One game'], ['3', 'Best of three'], ['5', 'Best of five']], String(setup.games), v => lobby.change({ setup: { games: Number(v) } }), 'Match'),
        !added(forge, setup.mode)?.seats && select([1, 2, 3, 4, 5, 6, 7, 8, 12, 16].map(n => [String(n), `${n} seats`]), String(lobby.seats.length), v => lobby.change({ seats: Number(v) }), 'Seats'))
      : h('p', {}, `${setup.kind === 'draft' ? 'A draft' : `${modeName(setup.mode, forge)}${setup.kind === 'tournament' ? ' tournament' : ''}, best of ${setup.games}`}`));
}

function seats(forge, lobby) {
  const me = lobby.players.find(p => p.id === forge.player.id);
  const mine = lobby.seats.find(s => s.player === me.id);
  const standing = lobby.players.filter(p => !lobby.seats.some(s => s.player === p.id));
  return h('div', {},
    h('ul', { class: 'list' }, lobby.seats.map(s => seatRow(forge, lobby, s))),
    standing.length > 0 && h('p', {}, `Without a seat: ${standing.map(p => p.name).join(', ')}`),
    lobby.leads
      ? button('Start', () => lobby.start(), { class: 'main' })
      : mine && button(me.ready ? 'Not ready' : 'Ready', () => lobby.ready(!me.ready), { class: 'main', disabled: !me.deck && lobby.data.setup.kind !== 'draft' && !added(forge, lobby.data.setup.mode)?.dealsDecks }));
}

function seatRow(forge, lobby, s) {
  const player = lobby.players.find(p => p.id === s.player);
  const who = player ? player.name : s.for === 'ai' ? s.name ?? "Forge's AI" : s.for === 'closed' ? 'Closed' : 'Free';
  const deck = player ? player.deck : s.deck;
  const notes = player && [player.id === lobby.data.leader && 'leader', player.llm ? 'LLM' : player.bot && 'bot', !player.here && 'away', player.ready && 'ready'];
  return h('li', { class: 'row' },
    h('strong', {}, who),
    h('span', {}, [...(notes || []), player && (deck?.name ?? (lobby.data.setup.kind === 'draft' || added(forge, lobby.data.setup.mode)?.dealsDecks ? '' : 'choosing a deck'))].filter(Boolean).join(', ')),
    s.for === 'player' && !player && button('Sit here', () => lobby.takeSeat(s.seat)),
    lobby.leads && !player && select([['player', 'For a player'], ['ai', "Forge's AI"], ['closed', 'Closed']], s.for, v => lobby.changeSeat(s.seat, { for: v }), `Seat ${s.seat + 1}`),
    lobby.leads && player && player.id !== forge.player.id && button('Remove', () => lobby.removePlayer(player.id)));
}

async function deckChooser(forge, lobby, mode) {
  const { decks } = await forge.request('listDecks');
  const legal = decks.filter(d => d.legal.includes(mode));
  const list = h('textarea', { rows: 6, 'aria-label': 'Decklist', placeholder: mode === 'constructed' ? '4 Lightning Bolt\n20 Mountain\n...' : 'Commander\n1 Krenko, Mob Boss\n\nDeck\n1 Lightning Bolt\n...' });
  return [
    h('h2', {}, 'Your deck'),
    select([['', 'Choose a deck'], ['random', 'Any precon'], ...legal.map(d => [d.id, `${d.name}${d.colors ? ` (${d.colors})` : ''}`])], '', id => id && lobby.chooseDeck(id), 'Deck'),
    h('details', {}, h('summary', {}, 'Paste a decklist'), list, button('Use it', async () => {
      const read = await forge.request('importDeck', { text: list.value, kind: mode });
      const unread = read.problems.filter(p => p.code !== 'warning');
      if (unread.length) throw new Error(`Forge can't use: ${unread.map(p => p.line).join(', ')}`);
      await lobby.chooseDeck({ name: read.name ?? 'My deck', sections: read.sections });
    })),
  ];
}

/** What people say, with a line to write on. The game shows it too. */
export function chat(lobby, listen) {
  const lines = h('ol', { class: 'chat', 'aria-live': 'polite' });
  const text = h('input', { 'aria-label': 'Say something', placeholder: 'Say something', maxlength: 500, autocomplete: 'off' });
  const add = line => { lines.append(h('li', {}, h('strong', {}, line.from.name), ' ', line.text)); lines.scrollTop = lines.scrollHeight; };
  lobby.chat.forEach(add);
  listen(lobby, 'chat', add);
  return h('section', { class: 'panel' }, lines,
    h('form', { class: 'row', onsubmit: e => { e.preventDefault(); attempt(async () => { await lobby.say(text.value); text.value = ''; }); } }, text, h('button', {}, 'Say')));
}
