# Errors

Whatever goes wrong is a `SocketForgeError`, with a `message` for people and a `code` for programs.

```js
try { await lobby.start(); }
catch (e) { if (e.code === 'notReady') show(e.message); else throw e; }
```

Most codes are the server's, and its [protocol](https://github.com/drowsyprof/socket-forge/blob/main/docs/protocol.md) lists them. The library has three of its own:

| Code | |
| --- | --- |
| `unreachable` | There is no server at that address. |
| `closed` | There is no connection now. |
| `badAnswer` | The answer doesn't fit the question. |

After a wrong password, code or key, `wait` says how many seconds to wait before the next try.
