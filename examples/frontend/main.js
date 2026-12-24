// A small frontend for Socket Forge. This file connects and decides which screen shows:
// lobbies.js without a lobby, lobby.js in one, game.js on a seat with a game, and draft.js in a draft.
import { connect, takeAdminKey } from './socket-forge/index.js';
import { attempt, button, h, show, toast } from './dom.js';
import { lobbiesScreen } from './lobbies.js';
import { lobbyScreen } from './lobby.js';
import { gameScreen } from './game.js';
import { draftScreen } from './draft.js';
import { SUPPORTS } from './modes.js';
import { myMatch } from './tournament.js';

const adminKey = takeAdminKey() ?? undefined;

async function start(secret = JSON.parse(sessionStorage.secret ?? '{}')) {
  show(h('p', {}, 'Connecting...'));
  let forge;
  try {
    forge = await connect(location.origin, { app: { name: 'example-frontend' }, name: localStorage.playerName, supports: SUPPORTS, adminKey, ...secret });
  } catch (e) {
    delete sessionStorage.secret;
    show(signIn(e));
    return;
  }
  // For when the page is loaded again. The library keeps the player's own key.
  sessionStorage.secret = JSON.stringify(secret);
  forge.on('disconnected', () => toast('Lost the connection. Trying again...'));
  forge.on('connected', () => toast('Connected again.'));
  forge.on('closed', why => show(h('p', {}, why?.message ?? 'Disconnected.'), button('Connect again', () => start())));
  forge.on('lobbyChanged', () => draw(forge));
  forge.on('seatChanged', () => draw(forge));
  draw(forge);
}

/** Asks for what a server on a network needs. */
function signIn(error) {
  const password = h('input', { type: 'password', autocomplete: 'current-password' });
  return h('form', { class: 'panel', onsubmit: e => { e.preventDefault(); start({ password: password.value }); } },
    h('h1', {}, 'Join the server'),
    h('p', { role: 'alert' }, error.message),
    h('label', {}, 'Password', password),
    h('button', {}, 'Connect'));
}

function draw(forge) {
  const { lobby, seat } = forge;
  // What the last screen listened to is of no use to the next.
  drawn.abort();
  drawn = new AbortController();
  const screen = { forge, listen: (from, event, listener) => drawn.signal.addEventListener('abort', from.on(event, listener)) };
  if (!lobby) lobbiesScreen(screen);
  else {
    const now = doing(forge, lobby, seat);
    if (now === 'game') gameScreen(screen, () => draw(forge));
    else {
      if (now === 'draft') draftScreen(screen);
      else lobbyScreen(screen);
      screen.listen(lobby, 'changed', () => { if (doing(forge, lobby, seat) !== now) draw(forge); });
    }
  }
}

/** `draft`, `game`, or null for the lobby itself, where a player in a tournament also waits for the others. */
function doing(forge, lobby, seat) {
  const { state, data } = lobby;
  if (state === 'setup') return null;
  if (data.setup.kind === 'draft') return 'draft';
  if (!seat) return null;
  if (data.setup.kind === 'tournament') return (myMatch(forge, lobby)?.state ?? 'over') === 'over' ? null : 'game';
  return 'game';
}
let drawn = new AbortController();

attempt(() => start());
