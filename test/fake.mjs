// A server that answers as Socket Forge does, for the library's tests: each test says what it answers.
import { WebSocketServer } from 'ws';

export async function fakeServer() {
  const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  await new Promise(r => wss.on('listening', r));
  const answers = {
    hello: (m, send) => {
      send({ type: 'welcome', protocol: 1, forge: '2.0', player: { id: 'p1', name: m.name ?? 'Player 1' }, playerKey: 'key-1', admin: m.adminKey === 'admin-key', canCreateLobbies: true, ref: m.ref });
      send({ type: 'seated', table: null, seat: null });
      send({ type: 'lobbies', lobbies: [] });
    },
  };
  const server = {
    url: `http://127.0.0.1:${wss.address().port}`,
    /** What clients sent, oldest first. */
    got: [],
    /** Says how to answer a message, in place of `done`. */
    on: (type, answer) => { answers[type] = answer; },
    /** Sends to everyone. */
    send: m => wss.clients.forEach(c => c.send(JSON.stringify(m))),
    drop: () => wss.clients.forEach(c => c.terminate()),
    close: () => { server.drop(); wss.close(); },
  };
  wss.on('connection', ws => ws.on('message', data => {
    const m = JSON.parse(data);
    server.got.push(m);
    const send = x => ws.send(JSON.stringify(x));
    if (answers[m.type]) answers[m.type](m, send, ws);
    else send({ type: 'done', ref: m.ref });
  }));
  return server;
}

/** A lobby as the server sends it. */
export const lobby = (more = {}) => ({
  type: 'lobby', id: 'L1', name: 'Friday', open: true, code: 'K7QM-2XHD', leader: 'p1', state: 'setup', allow: { bots: true, llms: true },
  setup: { kind: 'game', mode: 'constructed', games: 1, rules: {} }, players: [{ id: 'p1', name: 'Ann', here: true, ready: false }],
  seats: [{ seat: 0, for: 'player', player: 'p1' }, { seat: 1, for: 'player' }], ...more,
});
