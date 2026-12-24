# Peer to peer

People can play on your server from anywhere with no port to open. You give them a **join code**, and their page connects to yours through [PeerJS](https://peerjs.com/). This part of the library is optional, and needs one more package:

```bash
npm install peerjs
```

## Joining someone's server

```js
import { connectByCode } from 'socket-forge.js/peer';

const forge = await connectByCode('K7QM-2XHD-9TRW-4BNC', { name: 'Ben' });
```

From there it is a connection like any other: list the lobbies, join one and play. When it can't connect, the error says why, in words for the player.

Only the messages come through. Card pictures, music and other files don't, so load those from a server of the player's own. The cards are the same there.

To make the `SocketForge` yourself, `throughCode(code)` gives the address and the options for it.

## Letting people in

Only the admin can. Their page carries the guests, so it works for as long as the page is open:

```js
import { hostPeers } from 'socket-forge.js/peer';

const host = await hostPeers(forge);
console.log(host.code);
host.on('changed', () => console.log(host.state, host.guests, host.problem));
```

| | |
| --- | --- |
| `host.code` | The join code to give out. The server makes a new one each time it starts. |
| `host.state` | `starting`, `open`, `failed` (it tries again by itself), `elsewhere` (another of your pages carries the guests) or `off`. |
| `host.newCode()` | Makes a new code. The old one stops working, and the guests who are here stay. |
| `host.turnOff()` | Turns it off. |
| `host.close()` | Stops carrying guests here, without turning it off. |

Three things a frontend should do:

- **Warn before the page closes** while `host.guests` isn't 0, since they would all lose their connection. In a browser, that is `beforeunload`.
- **Go on after a reload.** `forge.welcome.peer` is there while peer to peer is on. Call `hostPeers` again then, and the code stays the same.
- **Offer a new code when the admin bans someone.** A banned player who still has the code could come back as someone new.

## How it works

The join code is a password that the server makes. A hash of it is the page's name at PeerJS, so PeerJS never sees the code itself, and the server checks the code when a guest connects. PeerJS's public server introduces the two pages, and then they talk to each other directly, encrypted by WebRTC.

The admin's page opens a connection of its own to the server for every guest. It only passes messages on, and nothing of the admin's goes with them, so a guest has the same rights as anyone else.

To use a PeerJS server of your own, give both sides the same `peerOptions`: `hostPeers(forge, { peerOptions: { host: 'peers.example.com' } })`.
