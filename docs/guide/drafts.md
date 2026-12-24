# Drafts and tournaments

A lobby's `setup.kind` says what its leader starts: a `game`, a `draft` or a `tournament`. The seats, chat and invites are the same for all three.

## Drafting

```js
const { blocks } = await forge.request('draftChoices');
await lobby.change({ setup: { kind: 'draft', draft: { pool: 'Block', product: blocks[0].name } } });
await lobby.start();
```

While the draft goes on, `lobby.draft` is what this player sees of it, and `draftPack` tells of each change. Its `pack` is empty while they wait for the next one:

```js
lobby.on('draftPack', ({ pack, picked, seconds }) => draw(pack, picked, seconds));
await lobby.pick(3);   // the fourth card of lobby.draft.pack
```

`pick` can fail with `latePick`: the time ran out, and the first card was taken for them. Another `draftPack` has come by then, so there is nothing to do but show it.

After the last pick the lobby is in `setup` again, with the kind `game` and the decks that Forge built from everyone's picks. `lobby.drafted` is this player's. They can change it before they are ready:

```js
const { name, sections, mainMin, problem } = lobby.drafted;
await lobby.chooseDeck({ name, sections: { Main: [...], Commander: [] } });
```

The deck can have any cards they drafted and any number of basic lands. The server puts the rest in the sideboard.

The leader can start a game with these decks now, or set the kind to `tournament` first.

## Tournaments

```js
await lobby.change({ seats: 8, setup: { kind: 'tournament', games: 3, tournament: { system: 'swiss' } } });
await lobby.start();
```

`lobby.data.tournament` has the players, the matches of each round and the standings. Players are numbers there: their place in `players`.

Each match has a table of its own, so `seatChanged` tells a player when their next match starts, and it plays like any other game. When one of its games is over and the match isn't, both players call `lobby.ready()` and the next game starts. After a round everyone still in it does the same for the next round. The leader can go on without them with `nextGame`.

Whoever leaves the lobby loses the matches they had left. The last tournament stays in `lobby.data.tournament` until the leader starts something else.

### Saved tournaments

The server saves a tournament after every game, until it has been played to the end. The admin can go on with one:

```js
const { tournaments } = await forge.request('listTournaments');
await forge.request('resumeTournament', { tournament: tournaments[0].id });
```

That opens a lobby whose seats are the tournament's places (`lobby.data.resumes`). Whoever sits in a place plays on with its deck, so nobody chooses one. `lobby.start()` goes on.
