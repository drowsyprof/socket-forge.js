# Everything else

Decks, settings and Forge's own modes have no classes of their own. `forge.request` sends any message of the [protocol](https://github.com/drowsyprof/socket-forge/blob/main/docs/protocol.md) and resolves with the message that answers it. Both are typed, so an editor lists the messages, their fields and what they mean.

```js
const { decks } = await forge.request('listDecks');
const { puzzles } = await forge.request('listPuzzles');         // the admin's
await forge.request('startPuzzle', { puzzle: puzzles[0].id });
```

A request has no time limit. The server answers every one, and a few wait for a person first: a game can ask a question before it starts, which comes to `forge.seat`.

## Events

Each message the server sends is an event of `forge` too, by its type. `message` tells of all of them.

```js
forge.on('lobbies', ({ lobbies }) => drawList(lobbies));
forge.on('quest', quest => drawQuest(quest));
```

## Files

Pictures and lists are at addresses on the server, which messages give as a path. `forge.file(path)` makes the full address, with the token that a server with a password needs:

```js
image.src = forge.file(card.img);
const cards = await (await fetch(forge.file('/cards.json'))).json();
```

## Types

The types of single things (`Card`, `Decklist`, `LobbySetup`...) are in `Protocol`:

```ts
import type { Protocol } from 'socket-forge.js';

function draw(card: Protocol.Card) { /* ... */ }
```
