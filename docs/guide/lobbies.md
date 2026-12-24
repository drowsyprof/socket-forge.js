# Lobbies

People meet in a lobby, choose their decks and play. A player is in one lobby at a time.

```js
const lobby = await forge.createLobby({ name: 'Friday', setup: { mode: 'commander' } });
console.log(`Invite code: ${lobby.code}`);

// Someone else:
const [open] = await forge.lobbies();
const lobby = await forge.joinLobby({ id: open.id });   // or { code: 'K7QM-2XHD' }
await lobby.chooseDeck('random');
await lobby.ready();
```

`forge.lobby` is the lobby the player is in now, and `lobbyChanged` tells when that changes: also when the leader removes them, or when they come back to a lobby after connecting again.

The lobby's `players`, `seats`, `state` and the rest (`lobby.data`) are always as the server last sent them. Draw the lobby from them on each `changed`:

```js
forge.on('lobbyChanged', lobby => {
  if (!lobby) { showLobbies(); return; }
  lobby.on('changed', () => draw(lobby));
  lobby.on('chat', line => addLine(line.from.name, line.text));
  draw(lobby);
});
```

`lobby.leave()` leaves it. During a game, that concedes the game.

## The leader

Whoever makes a lobby leads it. `lobby.leads` says whether that is this player. The leader changes the setup, decides who each seat is for, and starts the match:

```js
await lobby.changeSeat(1, { for: 'ai', deck: 'random' });   // Forge's AI plays it
await lobby.change({ setup: { games: 3 } });                 // best of three
await lobby.start();
```

`start` fails with `notReady` while something is missing, and the error's message says what. After a game of a longer match the lobby is `between` games, until the leader calls `nextGame`.

When someone doesn't come back during a game, the leader can hand their seat to Forge's AI with `changeSeat(seat, { for: 'ai' })`, or to someone in the lobby who has no seat with `changeSeat(seat, { player: id })`. People can join while a match is played, and have no seat until then.
