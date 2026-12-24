// A game: the board, the prompt with its two buttons, and Forge's questions. Every click goes to
// Forge as it is. Forge decides what it does, and the next state shows it.
import { button, h, show, toast } from './dom.js';
import { chat } from './lobby.js';
import { modeNotes } from './modes.js';
import { questionForm } from './question.js';
import { myMatch } from './tournament.js';

export function gameScreen({ forge, listen }, back) {
  const { lobby, seat } = forge;
  const board = h('div', { class: 'board' }), prompt = h('div', { class: 'prompt panel' }), questions = h('div'), side = h('div'), waiting = h('div'), notes = h('div');
  const log = h('ol', { class: 'log' });
  let result = null;
  show(h('div', { class: 'game' }, board, h('aside', {}, notes, prompt, questions, waiting, side, h('details', {}, h('summary', {}, 'Log'), log), chat(lobby, listen))));

  const drawBoard = () => {
    if (!seat.state) return;
    const { board: b, me } = seat.state;
    board.replaceChildren(...boardPart(forge, b, seat, me));
    waiting.replaceChildren(stack(new CardView(forge, seat, b), b));
    log.replaceChildren(...(b.log ?? []).slice(-40).map(line => h('li', {}, line)));
    log.scrollTop = log.scrollHeight;
    drawPrompt();
  };
  const drawPrompt = () => prompt.replaceChildren(...(result ? gameEnd(forge, lobby, result, back) : promptPart(seat)));
  const drawQuestions = () => questions.replaceChildren(...seat.questions.map(q => questionForm(forge, q)));
  const drawSide = () => {
    // Someone without a seat in the lobby watches a game between Forge's AIs.
    const plays = lobby.seats.some(s => s.player === forge.player.id);
    side.replaceChildren(...missing(lobby), plays
      ? button('Concede', () => { if (confirm('Concede this game?')) return seat.concede(); })
      : lobby.leads ? button('End the game', () => lobby.endGame()) : '');
  };

  listen(seat, 'state', drawBoard);
  listen(seat, 'prompt', drawPrompt);
  listen(seat, 'question', drawQuestions);
  listen(seat, 'answered', drawQuestions);
  listen(seat, 'notice', n => toast(n.message || n.title || "You can't do that now."));
  listen(seat, 'dice', d => toast(`Rolled ${d.planar ?? d.results.join(', ')}`));
  listen(seat, 'started', () => { result = null; drawQuestions(); drawPrompt(); });
  listen(seat, 'gameOver', r => { result = r; drawPrompt(); });
  // Forge couldn't start the game, so no other end of it comes.
  listen(forge, 'message', m => { if (m.type === 'error' && m.ref === undefined && m.code === 'setupFailed') { result = { failed: m.message }; drawPrompt(); } });
  const drawNotes = () => notes.replaceChildren(...modeNotes(lobby));
  listen(lobby, 'modeNotes', drawNotes);
  listen(lobby, 'changed', () => { drawSide(); drawPrompt(); drawNotes(); });
  drawNotes();
  drawBoard();
  drawPrompt();
  drawQuestions();
  drawSide();
}

function promptPart(seat) {
  const p = seat.prompt;
  if (!p) return [h('p', {}, 'Starting...')];
  const board = seat.state?.board;
  return [
    board && h('p', { class: 'step' }, `Turn ${board.turn}, ${(board.phase ?? 'starting').toLowerCase().replaceAll('_', ' ')}`),
    h('p', {}, p.message || 'Waiting for the others.'),
    h('div', { class: 'row' },
      p.ok && button(p.ok, () => seat.ok(p.decision), { class: 'main', disabled: !p.okEnabled }),
      p.cancel && button(p.cancel, () => seat.cancel(p.decision), { disabled: !p.cancelEnabled }),
      p.input === 'InputAttack' && button('Attack with everything', () => seat.attackWithEverything())),
  ].filter(Boolean);
}

/** The table: the others' side, then the player's own with their hand. Without a seat it is one to look at. */
export function boardPart(forge, b, seat = null, me = null) {
  const mine = b.players.find(p => p.id === me);
  const view = new CardView(forge, seat, b);
  return [...b.players.filter(p => p !== mine).map(p => playerArea(view, p)), ...(mine ? [playerArea(view, mine, true), hand(view, mine)] : [])];
}

function gameEnd(forge, lobby, r, back) {
  const { match } = r;
  const mine = myMatch(forge, lobby);
  const me = lobby.players.find(p => p.id === forge.player.id);
  return [
    r.failed ? h('p', { role: 'alert' }, r.failed) : h('h2', {}, r.draw ? 'A draw' : r.won ? 'You won' : `${r.winner ?? 'Someone else'} won`),
    match && match.games > 1 && h('p', {}, `Games: ${match.won} won, ${match.lost} lost`),
    mine?.state === 'between' ? button(me.ready ? 'Waiting for the other player' : 'Ready for the next game', () => lobby.ready(), { class: 'main', disabled: me.ready })
      : lobby.state === 'between' && lobby.data.setup.kind === 'game' ? lobby.leads ? button('Next game', () => lobby.nextGame(), { class: 'main' }) : h('p', {}, 'The leader starts the next game.')
      : mine?.state === 'playing' ? null : button('Back to the lobby', back, { class: 'main' }),
  ].filter(Boolean);
}

/** Who has lost their connection, for whom the leader can let Forge's AI play on. */
const missing = lobby => lobby.players.filter(p => !p.here).map(p => {
  const s = lobby.seats.find(x => x.player === p.id && x.for === 'player' && x.gameSeat != null);
  return s && h('p', { class: 'row' }, `${p.name} is away.`, lobby.leads && button("Let Forge's AI play on", () => lobby.changeSeat(s.seat, { for: 'ai' })));
}).filter(Boolean);

function stack(view, board) {
  return h('section', { class: 'stack', 'aria-label': 'Stack' }, board.stack.map(item =>
    h('button', { type: 'button', onclick: () => view.seat.clickStackItem(item.id), title: item.text }, item.source && view.picture(item.source, true), h('span', {}, item.text))));
}

function playerArea(view, p, mine = false) {
  const { seat, selection } = view;
  const ref = `player:${p.id}`;
  const zone = name => p.zones[name] ?? [];
  const attached = zone('Battlefield').filter(c => c.attachedTo != null);
  const permanents = zone('Battlefield').filter(c => c.attachedTo == null);
  const lands = permanents.filter(c => /\bLand\b/.test(c.type) && !/\bCreature\b/.test(c.type));
  const row = cards => cards.length > 0 && h('div', { class: 'cards' }, cards.map(c => view.card(c, attached)));
  const rest = row(permanents.filter(c => !lands.includes(c)));
  // A card attached to someone else's permanent, or to a player, isn't under any of these.
  const elsewhere = row(attached.filter(c => !permanents.some(x => x.id === c.attachedTo)));
  return h('section', { class: `player ${mine ? 'mine' : ''} ${p.priority ? 'priority' : ''}` },
    h('header', { class: 'row' },
      h('button', { type: 'button', class: view.mark(ref), onclick: () => seat?.clickPlayer(p.id) }, `${p.name}: ${p.life}`),
      h('span', {}, [`${p.counts.Hand ?? 0} in hand`, `${p.counts.Library ?? 0} in library`, ...Object.entries(p.counters ?? {}).map(([k, n]) => `${n} ${k}`), p.lost && 'out of the game'].filter(Boolean).join(', ')),
      Object.entries(p.mana).filter(([, n]) => n > 0).map(([color, n]) =>
        h('button', { type: 'button', disabled: !mine, onclick: () => seat.payWithMana(color), title: 'Pay with this mana' }, `${n} ${color}`))),
    mine ? [rest, elsewhere, row(lands)] : [row(lands), elsewhere, rest],
    // Commanders and playable cards are out in the open. The other piles open when a click there does something.
    row(zone('Command').filter(c => c.piece !== 'effect' || selection.actionable.includes(c.id))),
    h('div', { class: 'row' }, ['Graveyard', 'Exile', 'Library'].filter(z => zone(z).length).map(z => {
      const open = view.piles.has(p.id + z) || zone(z).some(c => view.mark(`card:${c.id}`));
      return h('details', { open, ontoggle: e => view.piles[e.target.open ? 'add' : 'delete'](p.id + z) }, h('summary', {}, `${z} (${p.counts[z]})`), row(zone(z)));
    })),
    // Forge shows cards of others' hands when an effect does.
    !mine && row(zone('Hand').filter(c => !c.hidden)));
}

/** Your hand, which stays in sight at the bottom of the window. */
const hand = (view, p) => h('section', { class: 'hand cards', 'aria-label': 'Your hand' }, (p.zones.Hand ?? []).map(c => view.card(c)));

/** The piles left open, by player and zone. */
const piles = new Set();

/** Draws the cards of one state, marked with what a click on them would do. */
class CardView {
  constructor(forge, seat, board) {
    this.forge = forge;
    this.seat = seat;
    this.board = board;
    this.selection = board.selection ?? { targets: [], chosen: [], actionable: [] };
    this.piles = piles;
  }

  /** `chosen`, `target`, `actionable`, or nothing. */
  mark(ref) {
    const { targets, chosen, actionable, mana = [] } = this.selection;
    if (chosen.includes(ref)) return 'chosen';
    if (targets.includes(ref)) return 'target';
    const id = Number(ref.slice(5));
    if (!ref.startsWith('card:')) return '';
    return actionable.includes(id) ? 'actionable' : mana.includes(id) ? 'mana' : '';
  }

  card(c, attached = []) {
    const { attackers } = this.board.combat;
    const attack = attackers.find(a => a.card === c.id);
    const blocks = attackers.filter(a => a.blockers.includes(c.id)).map(a => this.name(a.card));
    const notes = [
      attack && `attacks ${this.name(attack.defender)}`,
      blocks.length > 0 && `blocks ${blocks.join(', ')}`,
      c.damage > 0 && `${c.damage} damage`,
      c.sick && c.power != null && 'summoning sick',
      ...Object.entries(c.counters ?? {}).map(([k, n]) => `${n} ${k}`),
      c.exiledFor,
    ].filter(Boolean);
    return h('div', { class: 'slot' },
      h('button', { type: 'button', class: `card ${c.tapped ? 'tapped' : ''} ${this.mark(`card:${c.id}`)}`, onclick: () => this.seat?.clickCard(c.id), title: about(c), 'aria-label': [c.name ?? 'A hidden card', c.tapped && 'tapped', ...notes].filter(Boolean).join(', ') },
        this.picture(c),
        c.power != null && h('span', { class: 'size' }, `${c.power}/${c.toughness}`),
        notes.length > 0 && h('span', { class: 'notes' }, notes.join(', '))),
      attached.filter(a => a.attachedTo === c.id).map(a => this.card(a)));
  }

  picture(c, art = false) { return picture(this.forge, c, art); }

  /** What `card:41`, `player:2` or a card's id is called. */
  name(ref) {
    const [kind, id] = typeof ref === 'number' ? ['card', ref] : (ref ?? '').split(':');
    const { players } = this.board;
    if (kind === 'player') return players.find(p => p.id === Number(id))?.name ?? 'a player';
    return players.flatMap(p => Object.values(p.zones).flat()).find(c => c.id === Number(id))?.name ?? 'something';
  }
}

const about = c => [c.name && `${c.name} ${c.cost ?? ''}`, c.type, c.text].filter(Boolean).join('\n');

/** A card's picture, or its text while there is none. */
export function picture(forge, card, art = false) {
  const c = card.face ?? card;
  const words = h('span', { class: 'words' }, c.name ? [h('strong', {}, c.name), ' ', c.cost, h('br'), c.type, h('br'), c.text] : card.faceDown ? 'Face down' : 'Hidden');
  if (!c.img) return words;
  return h('img', { src: forge.file(`/img?key=${encodeURIComponent(c.img)}${art ? '&crop=1' : ''}`), alt: c.name ?? '', loading: 'lazy', onerror: e => e.target.replaceWith(words) });
}
