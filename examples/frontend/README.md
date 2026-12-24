# Example frontend

A small web page that people can play whole games with: lobbies, seats, decks, chat, the board, and every question Forge asks. It also has drafts, tournaments and saved games. It is plain HTML, CSS and JavaScript, with no framework and no build step of its own, so that you can read all of it. Start your own frontend from it, or use it to try a server.

## Running it

1. In this repository, put the library into the example's folder:

   ```bash
   npm install
   npm run example
   ```

   It prints the folder's path.

2. In Socket Forge's `config.json`, set `frontend` to that path.
3. Start Socket Forge (`npm start` in its repository) and open the address it prints.

The server asks each time whether a file changed, so after an edit you only reload the page.

To play from another computer, see [Playing over a network](https://github.com/drowsyprof/socket-forge/blob/main/docs/settings.md#playing-over-a-network).

To play both sides on one computer, open `http://localhost:7171` in one tab and `http://127.0.0.1:7171` in another. Browsers keep what each address stores apart, so the server sees two players.

## The files

| File | What it does |
| --- | --- |
| `main.js` | Connects, asks for a password when the server wants one, and picks the screen. Start reading here. |
| `lobbies.js` | The list of lobbies, and making or joining one. |
| `lobby.js` | Seats, decks, chat, and what the leader arranges. |
| `game.js` | The board, the prompt and the end of a game. |
| `modes.js` | The modes that extensions add: their options, notes and questions, and the list of extensions for the admin. |
| `draft.js` | Picking cards, and making a deck of them. |
| `tournament.js` | A tournament's matches and standings. |
| `saved.js` | Saved games, and stepping through one. |
| `question.js` | A form for each kind of question. |
| `dom.js` | The few helpers they all draw with. |

Each screen is drawn again from the library's `lobby` or `seat` whenever that changes. Nothing on a page keeps its own copy of the game.

## What it leaves out

The admin's side (settings, Forge's solo modes, saved decks), a deck editor, animation and sound. It has only some of a lobby's settings. The library and the [protocol](https://github.com/drowsyprof/socket-forge/blob/main/docs/protocol.md) have all of them.
