# Getting started

Start Socket Forge first (`npm start` in its folder). It listens on `http://localhost:7171`.

The library isn't on npm yet. Install it from its repository:

```bash
npm install github:drowsyprof/socket-forge.js
```

```js
import { connect } from 'socket-forge.js';

const forge = await connect('http://localhost:7171', { app: { name: 'my-app', version: '1.0.0' }, name: 'Ann' });
console.log(`Playing on Forge ${forge.welcome.forge} as ${forge.player.name}`);
```

[`examples/bot.mjs`](https://github.com/drowsyprof/socket-forge.js/blob/main/examples/bot.mjs) is a whole program. Run it twice, and the two bots meet in a lobby and play each other.

## What to say when connecting

| Option | |
| --- | --- |
| `name`, `portrait` | How the player appears to others. |
| `bot`, `llm` | Set `bot` when a program makes the player's decisions, and `llm` when it uses generative AI. People want to know who they play. |
| `password`, `code` | What a server on a network may need: its password, or a join code from its admin. |
| `adminKey` | Makes this connection the server's admin. |
| `supports` | Extras to get, such as `events`. The protocol lists them. |

## Keys

The server gives each player a key, which the library keeps and sends the next time. That makes them the same player, in the same lobby and on the same seat. In a browser it is kept in local storage. In Node nothing is kept, unless you give `keys` something that does.

An admin key is kept the same way once the server has taken it. Keys are kept by server: one server's are never sent to another.

Socket Forge prints an address with the admin key when it starts. A page that is opened with that address reads the key like this, which also takes it out of the address:

```js
import { connect, takeAdminKey } from 'socket-forge.js';

const forge = await connect(location.origin, { adminKey: takeAdminKey() ?? undefined });
```

## Losing the connection

The library connects again by itself. `forge.lobby` and `forge.seat` stay the same objects, and the server sends their state again.

| Event | |
| --- | --- |
| `disconnected` | The connection was lost, and is being made again. Requests fail until then. |
| `connected` | It is back. |
| `closed` | It is over: you called `forge.close()` (null), or the server won't have the player back (the error). |

With `reconnect: false` a lost connection is `closed` at once.
