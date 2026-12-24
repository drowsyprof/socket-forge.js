# Extensions

A server can have extensions that add modes to Forge's: other rules, other cards, or a program that keeps score. [Socket Forge's documentation](https://github.com/drowsyprof/socket-forge/blob/main/docs/extensions.md) says what an extension is and how one is installed.

## In a frontend

`forge.welcome.modes` lists the added modes. Each has a name, a description, its options, and what a player's frontend has to show. Say in `supports` what yours can:

```js
const forge = await connect(url, { supports: ['notes', 'questions', 'status'] });
```

| | What to show |
| --- | --- |
| `status` | `lobby.status`: a line about how things stand, the same for everyone. |
| `notes` | `lobby.notes`: what the mode tells this player, such as a secret role. |
| `questions` | `lobby.questions`: what it asks them. Answer with `lobby.answer(question.id, [choice.id])`. |

The `modeNotes` and `changed` events of the lobby tell of changes. With these three a frontend can play any mode, one it has never heard of too: the example frontend's `modes.js` does, in a hundred lines.

Something made for a mode is nicer. Notes, questions and the status can have `data` for that, which each extension describes. `modeFit` says which of the two a mode gets:

```js
import { modeFit } from 'socket-forge.js';

modeFit(mode, supports, ['my-mode']);   // 'built', 'plain' or 'no'
```

Offer a `plain` mode with a word of warning, and leave out a `no`: the server wouldn't let this frontend's players join it.

## An extension's program

`socket-forge.js/extension` does the talking for a program written in JavaScript. Give it a function for each thing that `uses` names in `extension.json`:

```js
import { extension, Refusal } from 'socket-forge.js/extension';

await extension({
  checkLobby(game) {
    if (game.seats.length % 2) throw new Refusal('This needs an even number of players.');
  },
  prepareGame(game) {
    return { seats: game.seats.map(s => ({ seat: s.seat, team: s.seat % 2, startingLife: 30 })), sharedTeamTurns: true };
  },
  async started(game) {
    await game.status('Red against blue');
    for (const s of game.seats) if (s.player) await game.note({ id: 'team', title: s.seat % 2 ? 'You are red' : 'You are blue' }, [s.player]);
  },
});
```

`game` is a [`ModeGame`](/api/): one lobby's games of the mode. It has the options, the seats and what the players are told and asked, and keeps the same `state` from the lobby's start to its last game. The server starts the program again when it crashes, and then `state` is empty. What was kept with `game.keep(data)` is on `game.data` again.

A `Refusal` stops the game from starting, and its message goes to the players. Any other error does too, but they read only that the extension has a problem. The server's log has the rest.

### Setting the options

With `setOptions`, the program changes the mode's options while the lobby gets ready. It is called when the leader chooses the mode, and whenever they change an option or the number of seats. What it returns as `data` comes back the next time, so it can tell what the leader has changed:

```js
await extension({
  setOptions(options, { seats, data }) {
    // More life for more players, until the leader chooses a number of their own.
    const own = data?.own || (data && options.life !== data.life);
    const life = own ? options.life : seats * 10;
    return { options: { life }, data: { own, life } };
  },
});
```

### Making cards for a game

A card that is always the same belongs in the extension's `cards` folder. One that depends on the game can be made in `prepareGame`, from a script in Forge's card script language. It is only in that game:

```js
await extension({
  async prepareGame(game) {
    const zombie = (await game.listTokens()).find(t => t.script === 'b_2_2_zombie');
    await game.registerCard('Name:Walking Dead\nManaCost:no cost\nColors:black\nTypes:Creature Zombie\nPT:2/2\nOracle:', { img: zombie.img });
    return { addedSeats: [{ name: 'The Dead', playedBy: 'ai', checked: false, deck: { name: 'The Dead', sections: { Main: [{ name: 'Walking Dead', count: 60 }] } } }] };
  },
});
```

`listTokens` gives each token with the picture of its default printing. `game.tokenPrintings(script)` has all of its printings, each with an `img` of its own.

### Playing a seat

`prepareGame` can add seats that the program plays. `playSeat` gets a [`Seat`](playing.md) like the one a player has, with a connection of its own:

```js
await extension({
  prepareGame: () => ({ addedSeats: [{ name: 'The House', playedBy: 'program', deck: 'random' }] }),
  playSeat(game, seat) {
    seat.on('decide', ({ prompt }) => { if (prompt.okEnabled) seat.ok(); else seat.cancel(); });
    seat.on('question', question => question.answerDefault());
  },
});
```

To have Forge's AI play it, say `playedBy: 'ai'`.
