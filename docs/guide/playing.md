# Playing

`forge.seat` is the seat the player is on, or null. `seatChanged` tells when it changes, such as when a lobby's match starts.

| Event | |
| --- | --- |
| `state` | The game, as this seat may see it. The board is in `state.board`. |
| `prompt` | What Forge asks now: its text, and its two buttons (`ok` and `cancel`). |
| `question` | A choice that needs an answer of its own. |
| `answered` | A question was answered, perhaps in another tab. Take it away. |
| `decide` | It is this seat's turn to act, and `state` goes with `prompt`. For programs that play. |
| `notice`, `dice`, `started`, `gameOver` | What they say. |

## Acting

Everything is a button or a click, as in Forge's own client. What a click does depends on the prompt.

```js
const { seat } = forge;
seat.ok();                    // Pass, Keep, OK, Done...
seat.cancel();                // Cancel, Mulligan, No...
seat.clickCard(41);           // cast it, use it, choose it, attack, block or pay with it
seat.clickPlayer(2);
seat.attackWithEverything();  // declares the attackers; ok() then confirms them
seat.passUntilEndOfTurn();
```

`state.board.selection` says what can be clicked now: `actionable` cards while the seat has priority, and `targets` while it chooses. `seat.click(target)` takes one of those as it is.

You needn't wait for a click. What it did comes as the next `state` and `prompt`. A click that isn't possible is ignored, or gets a `notice`.

## A program that plays

`decide` comes once for each prompt. What to do depends on the prompt's `input` and the `selection`:

| `prompt.input` | To do |
| --- | --- |
| `InputPassPriority` | Click one of the `actionable` cards to play it, or `ok()` to pass. |
| `InputPayMana`, `InputPayManaOfCostPayment` | `ok()` pays by itself. `clickCard` pays with a land of your choice, and `cancel()` takes the spell back. |
| `InputAttack` | Click each attacker, or `attackWithEverything()`. Then `ok()`. |
| `InputBlock` | Click a blocker, after the attacker it is to block. Then `ok()`. |
| `InputConfirm`, `InputConfirmMulligan` | `ok()` or `cancel()`. The prompt's `ok` and `cancel` say what they mean. |
| Another, with `targets` | Click targets that aren't `chosen` yet, until `prompt.okEnabled`. Then `ok()`. |

A click that does nothing, or a question that is cancelled, leaves the same prompt, and `decide` doesn't come again for it. So a program must not wait after trying a card: when nothing has changed after a second or so, it should go on to its next choice, and in the end press `ok()`.

## Questions

Forge waits until a question is answered. Its `kind` says which method answers it:

| `kind` | Answer | |
| --- | --- | --- |
| `choose` | `q.choose(indexes)` | From `q.min` to `q.max` options. With `q.data.numbers`, `q.chooseNumber(n)` takes any number between those. |
| `confirm` | `q.confirm(yes)` | |
| `option` | `q.pick(index)` | One of several buttons. |
| `order` | `q.order(indexes)` | Every option, the top one first. |
| `assign` | `q.assign(amounts)` | An amount for each option, together `q.data.amount`. `'skip'` with `q.data.maySkip`. |
| `input` | `q.input(text)` | Null cancels. |
| `reveal` | `q.done()` | The person has looked at the cards. |
| `sideboard` | `q.sideboard(counts)` | For each of `q.data.cards`, how many go in the main deck. |

`q.answerDefault()` gives the answer that Forge takes when nobody answers in time. For a choice that may be left empty, that is nothing: "Choose an ability of…" is then cancelled, and the card isn't played. A program that means to play the card has to choose.

A method throws `badAnswer` for an answer of the wrong shape, and the question stays open. Combat damage has rules of its own, which Forge leaves to the client: see `ask` in the [protocol](https://github.com/drowsyprof/socket-forge/blob/main/docs/protocol.md).
