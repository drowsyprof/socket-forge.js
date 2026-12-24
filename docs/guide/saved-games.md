# Saved games

The server saves each game when it is over, to step through it later. Players see the games they were in, and the admin sees all of them.

```js
const { games } = await forge.request('listSavedGames');
const { info, log } = await forge.request('getSavedGame', { game: games[0].game });
```

`info` has the players, their decks and the result. `log` is Forge's log. The boards come in parts, since a long game has hundreds:

```js
const { boards } = await forge.request('getBoards', { game: info.game, from: 0, count: 20 });
```

Ask for more as someone gets there. `info.boards` says how many there are.

A board looks as it does in a seat's `state`, but with every card shown, so the code that draws a game can draw it too. It has nothing to click: no `selection`.

While a player's own lobby plays, all of this fails with `lobbyPlaying`, because it shows what others have in their decks and hands.
