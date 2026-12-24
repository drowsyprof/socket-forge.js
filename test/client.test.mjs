import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { connect, memoryKeys } from '../dist/index.js';
import { fakeServer, lobby } from './fake.mjs';

let server, forge;
beforeEach(async () => { server = await fakeServer(); });
afterEach(() => { forge?.close(); server.close(); });

const until = async done => { while (!done()) await new Promise(r => setTimeout(r, 5)); };
const next = (from, event) => new Promise(r => from.once(event, r));

test('says hello and keeps the welcome', async () => {
  forge = await connect(server.url, { app: { name: 'tests', version: '1' }, name: 'Ann', supports: ['events'] });
  assert.equal(forge.player.name, 'Ann');
  assert.equal(forge.connected, true);
  assert.equal(forge.admin, false);
  const { ref, ...hello } = server.got[0];
  assert.deepEqual(hello, { type: 'hello', protocol: 1, app: { name: 'tests', version: '1' }, name: 'Ann', supports: ['events'] });
});

test('requests resolve with their answer and reject with the error', async () => {
  forge = await connect(server.url);
  server.on('listDecks', (m, send) => send({ type: 'decks', decks: [], ref: m.ref }));
  assert.deepEqual((await forge.request('listDecks')).decks, []);
  server.on('startGame', (m, send) => send({ type: 'error', code: 'notReady', message: 'Ben is choosing a deck.', ref: m.ref }));
  await assert.rejects(forge.request('startGame'), { name: 'SocketForgeError', code: 'notReady', message: 'Ben is choosing a deck.' });
});

test('says why the server refused the connection', async () => {
  server.on('hello', (m, send, ws) => { send({ type: 'error', code: 'notAllowed', message: 'Wrong password.', wait: 4, ref: m.ref }); ws.close(); });
  await assert.rejects(connect(server.url, { password: 'x' }), { code: 'notAllowed', wait: 4 });
  await assert.rejects(connect('http://127.0.0.1:1'), { code: 'unreachable' });
});

test('keeps keys by server, and forgets an admin key that is no longer good', async () => {
  const keys = memoryKeys();
  forge = await connect(server.url, { keys, adminKey: 'admin-key' });
  forge.close();
  assert.equal(forge.admin, true);
  forge = await connect(server.url, { keys });
  forge.close();
  assert.equal(server.got[1].adminKey, 'admin-key');
  assert.equal(server.got[1].playerKey, 'key-1');
  const other = await fakeServer();
  const elsewhere = await connect(other.url, { keys });
  assert.ok(!('adminKey' in other.got[0]) && !('playerKey' in other.got[0]));
  elsewhere.close();
  other.close();

  server.on('hello', (m, send) => send({ type: 'error', code: 'notAllowed', message: 'Wrong key.', ref: m.ref }));
  await assert.rejects(connect(server.url, { keys }), { code: 'notAllowed' });
  assert.equal(keys.get(server.url, 'admin'), null);
  assert.equal(keys.get(server.url, 'player'), 'key-1');
});

test('every message has an event, and files get the token', async () => {
  server.on('hello', (m, send) => send({ type: 'welcome', player: { id: 'p1', name: 'A' }, playerKey: 'k', admin: false, filesToken: 'tok', ref: m.ref }));
  forge = await connect(server.url);
  const heard = next(forge, 'lobbies');
  server.send({ type: 'lobbies', lobbies: [{ id: 'L1' }] });
  assert.equal((await heard).lobbies[0].id, 'L1');
  assert.equal(forge.file('/img?key=c%3AShock'), `${server.url}/img?key=c%3AShock&token=tok`);
});

test('a lobby from joining it to leaving it', async () => {
  forge = await connect(server.url, { name: 'Ann' });
  server.on('joinLobby', (m, send) => { send(lobby()); send({ type: 'chat', player: 'p2', name: 'Ben', text: 'hi' }); send(lobby({ ref: m.ref })); });
  const joined = await forge.joinLobby({ code: 'K7QM-2XHD' });
  assert.equal(server.got.at(-1).code, 'K7QM-2XHD');
  assert.equal(joined, forge.lobby);
  assert.equal(joined.leads, true);
  assert.deepEqual(joined.chat.map(c => c.text), ['hi']);
  const changed = next(joined, 'changed');
  server.send(lobby({ leader: 'p2', state: 'playing' }));
  await changed;
  assert.equal(joined.state, 'playing');
  assert.equal(joined.leads, false);
  await joined.changeSeat(1, { for: 'ai' });
  assert.deepEqual({ ...server.got.at(-1), ref: 0 }, { type: 'changeSeat', for: 'ai', seat: 1, ref: 0 });
  // Its own list doesn't mean the player is out of it.
  server.on('listLobbies', (m, send) => send({ type: 'lobbies', lobbies: [], ref: m.ref }));
  await forge.lobbies();
  assert.equal(forge.lobby, joined);
  const left = next(forge, 'lobbyChanged');
  server.send({ type: 'leftLobby', lobby: 'L1', reason: 'removed' });
  assert.equal(await left, null);
  assert.equal(forge.lobby, null);
});

test('a lobby keeps the draft while it goes on, and the deck after it', async () => {
  forge = await connect(server.url);
  server.on('createLobby', (m, send) => send(lobby({ state: 'playing', ref: m.ref })));
  const mine = await forge.createLobby();
  server.send({ type: 'draftPack', lobby: 'L1', round: 2, rounds: 3, pick: 4, pass: 'right', pack: [{ name: 'Shock' }], picked: {} });
  await next(mine, 'draftPack');
  await mine.pick(0);
  const { round, pick, index } = server.got.at(-1);
  assert.deepEqual({ round, pick, index }, { round: 2, pick: 4, index: 0 });
  server.send(lobby({ drafted: true }));
  server.send({ type: 'draftedDeck', lobby: 'L1', name: 'Mine', sections: {}, mainMin: 40 });
  await next(mine, 'draftedDeck');
  assert.equal(mine.draft, null);
  assert.equal(mine.drafted.name, 'Mine');
  server.send(lobby());
  await next(mine, 'changed');
  assert.equal(mine.drafted, null, 'the leader chose another mode');
});

test('connects again by itself, to the same lobby and seat', async () => {
  forge = await connect(server.url, { name: 'Ann' });
  const back = (m, send) => {
    send({ type: 'welcome', player: { id: 'p1', name: 'Ann' }, playerKey: 'key-1', admin: false, ref: m.ref });
    send({ type: 'seated', table: 1, seat: 0 });
    send(lobby());
    send({ type: 'chat', player: 'p2', name: 'Ben', text: 'hi' });
  };
  server.on('createLobby', (m, send) => { send(lobby({ ref: m.ref })); send({ type: 'seated', table: 1, seat: 0 }); send({ type: 'chat', text: 'hi' }); send({ type: 'ask', id: 3, kind: 'confirm' }); });
  const mine = await forge.createLobby();
  await until(() => forge.seat?.questions.length === 1);
  const { seat } = forge;
  server.on('hello', back);
  const lost = next(forge, 'disconnected'), again = next(forge, 'connected');
  server.drop();
  await lost;
  await assert.rejects(forge.request('listDecks'), { code: 'closed' });
  await again;
  assert.equal(server.got.at(-1).playerKey, 'key-1');
  await until(() => mine.chat.length === 1 && seat.questions.length === 0);
  assert.equal(forge.lobby, mine);
  assert.equal(forge.seat, seat);

  // A server that started anew has no lobbies.
  server.on('hello', (m, send) => { back(m, x => ['welcome', 'seated'].includes(x.type) && send(x)); send({ type: 'lobbies', lobbies: [] }); });
  const none = next(forge, 'lobbyChanged');
  server.drop();
  assert.equal(await none, null);
});

test('stays away after a kick, and when told not to connect again', async () => {
  forge = await connect(server.url);
  const closed = next(forge, 'closed');
  server.send({ type: 'error', code: 'kicked', message: 'The admin has removed you.' });
  server.drop();
  assert.equal((await closed).code, 'kicked');
  const once = await connect(server.url, { reconnect: false });
  const gone = next(once, 'closed');
  server.drop();
  assert.equal((await gone).code, 'closed');
});

test('keeps what the server says once its Forge has loaded', async () => {
  server.on('hello', (m, send) => send({ type: 'welcome', loading: true, player: { id: 'p1', name: 'Ann' }, playerKey: 'k', admin: false, ref: m.ref }));
  forge = await connect(server.url);
  assert.equal(forge.welcome.loading, true);
  const loaded = next(forge, 'forgeLoaded');
  server.send({ type: 'forgeLoaded', aiProfiles: ['Default'] });
  await loaded;
  assert.equal(forge.welcome.loading, undefined);
  assert.deepEqual(forge.welcome.aiProfiles, ['Default']);
  assert.equal(forge.welcome.type, 'welcome');
});
