# What this is

A library for programs that connect to [Socket Forge](https://github.com/drowsyprof/socket-forge), a server that runs [Forge](https://github.com/Card-Forge/forge)'s Magic: The Gathering rules engine. Use it to write a frontend, a bot or a tool.

It does the parts that every such program needs:

- connects, says hello, keeps the keys that let a player come back, and connects again when the connection drops;
- gives each request its answer, or its error;
- keeps the lobby the player is in, and the seat they play;
- has TypeScript types for every message of the protocol.

It doesn't draw anything or decide any rules. Forge does the rules, on the server.

It works in browsers and in Node 22 or newer, and has no dependencies.

## How it is laid out

| | |
| --- | --- |
| [`connect`](getting-started.md) | Makes the connection, a `SocketForge`. |
| [`forge.lobby`](lobbies.md) | The lobby the player is in, or null. |
| [`forge.seat`](playing.md) | The seat the player is on, or null. |
| [`lobby.draft`](drafts.md) | Drafts and tournaments. |
| [`getBoards`](saved-games.md) | Games that the server saved. |
| [`forge.request`](requests.md) | Everything else: decks, settings, Forge's own modes. |
| [Errors](errors.md) | What can go wrong. |

To see all of it in use, read the [example frontend](https://github.com/drowsyprof/socket-forge.js/tree/main/examples/frontend).
