// The list of lobbies, and making or joining one.
import { attempt, button, h, show } from './dom.js';
import { added, allModes, extensionList } from './modes.js';
import { savedScreen } from './saved.js';

export const MODES = [['constructed', 'Constructed'], ['commander', 'Commander'], ['brawl', 'Brawl'], ['oathbreaker', 'Oathbreaker'], ['tinyleaders', 'Tiny Leaders']];
export const KINDS = [['game', 'A game'], ['draft', 'A draft'], ['tournament', 'A tournament']];
/** What a lobby plays, in words. */
export const modeName = (mode, forge) => ({ draft: 'Drafted decks', commanderDraft: 'Drafted Commander decks' })[mode] ?? MODES.find(([v]) => v === mode)?.[1] ?? added(forge, mode)?.name ?? mode;

export function lobbiesScreen(screen) {
  const { forge, listen } = screen;
  const list = h('ul', { class: 'list' });
  const name = h('input', { value: forge.player.name, maxlength: 40, 'aria-label': 'Your name' });
  const code = h('input', { placeholder: 'Invite code', 'aria-label': 'Invite code', autocomplete: 'off' });
  const mode = h('select', { 'aria-label': 'Mode' }, allModes(forge).map(([v, text]) => h('option', { value: v }, text)));
  const open = h('input', { type: 'checkbox', checked: true });
  open.checked = true;

  show(
    h('h1', {}, 'Lobbies'),
    h('form', { class: 'row', onsubmit: e => { e.preventDefault(); attempt(rename); } }, h('label', {}, 'Your name', name), h('button', {}, 'Change')),
    list,
    h('form', { class: 'row', onsubmit: e => { e.preventDefault(); attempt(() => forge.joinLobby({ code: code.value })); } }, code, h('button', {}, 'Join by code')),
    forge.welcome.canCreateLobbies && h('div', { class: 'row' }, mode, h('label', { class: 'check' }, open, 'Anyone can join'),
      button('Make a lobby', () => forge.createLobby({ open: open.checked, setup: { mode: mode.value } }))),
    button('Saved games', () => savedScreen(screen, () => lobbiesScreen(screen))),
    forge.admin && extensionList(screen),
  );

  async function rename() {
    await forge.request('setProfile', { name: name.value });
    localStorage.playerName = name.value;
  }

  function drawList(lobbies) {
    list.replaceChildren(...lobbies.map(l => h('li', { class: 'row' },
      h('strong', {}, l.name),
      h('span', {}, `${l.kind === 'draft' ? 'Draft' : `${modeName(l.mode, forge)}${l.kind === 'tournament' ? ' tournament' : ''}`}, ${l.players} of ${l.seats} here${l.state === 'setup' ? '' : ', playing'}${l.bots ? `, ${l.bots} played by a program` : ''}`),
      button('Join', () => forge.joinLobby({ id: l.id })))));
    if (!lobbies.length) list.append(h('li', {}, 'No open lobbies yet.'));
  }

  listen(forge, 'lobbies', m => drawList(m.lobbies));
  attempt(async () => drawList(await forge.lobbies()));
}
