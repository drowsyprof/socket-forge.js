import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, test } from 'node:test';
import { connect, memoryKeys } from '../dist/index.js';
import { connectByCode, hostPeers } from '../dist/peer.js';
import { joiner, outbox, peerId, PIECE, pieces, sha256 } from '../dist/peerwire.js';
import { fakeServer } from './fake.mjs';

// ---------- What goes over the channel ----------

test('a short message is one piece, and a long one is put together again', () => {
  assert.deepEqual(pieces('{"type":"act"}'), ['={"type":"act"}']);
  const long = 'é'.repeat(PIECE - 1) + '🐉' + 'ü'.repeat(2 * PIECE);
  const sent = pieces(long);
  assert.ok(sent.every(p => new TextEncoder().encode(p).length < 16384 && !/[\ud800-\udbff]$/.test(p)));
  const join = joiner();
  assert.deepEqual(sent.map(join), [...sent.slice(1).map(() => null), long]);
  assert.equal(join('={}'), '{}', 'the next message starts afresh');
});

test('while the channel is backed up, a new state takes the place of the one that waits', () => {
  const sent = [];
  let busy = false;
  const out = outbox(text => sent.push(JSON.parse(text)), () => busy);
  const push = m => out.push(JSON.stringify(m));
  push({ type: 'state', n: 1 });
  busy = true;
  for (let n = 2; n < 50; n++) push({ type: 'state', n });
  push({ type: 'notice', n: 1 });
  push({ type: 'notice', n: 2 });
  push({ type: 'lobby', ref: 5 });
  push({ type: 'lobby', n: 1 });
  push({ type: 'state', n: 50 });
  assert.deepEqual([sent.length, out.waiting], [1, 5]);
  busy = false;
  out.drain();
  assert.deepEqual(sent.slice(1), [{ type: 'state', n: 50 }, { type: 'notice', n: 1 }, { type: 'notice', n: 2 }, { type: 'lobby', ref: 5 }, { type: 'lobby', n: 1 }], 'every answer goes out');
});

test("a code's ID is the same however it is typed, and doesn't show it", () => {
  assert.equal(peerId('k7qm 2xhd9trw-4bnc'), peerId('K7QM-2XHD-9TRW-4BNC'));
  assert.match(peerId('K7QM-2XHD-9TRW-4BNC'), /^socket-forge-[0-9a-f]{40}$/);
  for (const text of ['', 'abc', 'é'.repeat(40), 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(200)]) assert.equal(sha256(text), createHash('sha256').update(text).digest('hex'));
});

// ---------- Both ends, with a stand-in for PeerJS ----------

const wait = ms => new Promise(done => setTimeout(done, ms));
const until = async done => { while (!done()) await wait(5); };
let peers;

/** Works as PeerJS does, for the pages in this file. */
class FakePeer {
  #on = {};
  open = false; disconnected = false; destroyed = false; channels = [];
  constructor(id, options) {
    this.id = typeof id === 'string' ? id : `guest-${Math.random()}`;
    this.options = options ?? id;
    setTimeout(() => {
      if (peers.has(this.id)) { this.emit('error', { type: 'unavailable-id' }); return; }
      peers.set(this.id, this);
      this.open = true;
      this.emit('open', this.id);
    });
  }
  on(event, listener) { (this.#on[event] ??= []).push(listener); }
  once(event, listener) { this.on(event, listener); }
  off() { }
  emit(event, value) { for (const l of this.#on[event] ?? []) l(value); }
  connect(id) {
    const [here, there] = channelPair();
    this.channels.push(here);
    setTimeout(() => {
      const other = peers.get(id);
      if (!other) { this.emit('error', { type: 'peer-unavailable' }); return; }
      other.channels.push(there);
      other.emit('connection', there);
      for (const c of [here, there]) { c.open = true; c.emit('open'); }
    });
    return here;
  }
  reconnect() { this.disconnected = false; }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (peers.get(this.id) === this) peers.delete(this.id);
    for (const c of this.channels) c.close();
  }
}

function channelPair() {
  const make = () => {
    const on = {};
    return {
      open: false,
      on: (event, listener) => (on[event] ??= []).push(listener),
      emit: (event, value) => { for (const l of on[event] ?? []) l(value); },
      send(piece) { assert.ok(this.open); setTimeout(() => this.other.emit('data', piece)); },
      close() { if (!this.open) return; this.open = this.other.open = false; this.emit('close'); this.other.emit('close'); },
    };
  };
  const a = make(), b = make();
  a.other = b;
  b.other = a;
  return [a, b];
}

let server, admin, host, guest, code;
beforeEach(async () => {
  peers = new Map();
  code = 'K7QM-2XHD-9TRW-4BNC';
  server = await fakeServer();
  server.on('peer', (m, send) => {
    if (m.newCode) code = 'AAAA-BBBB-CCCC-DDDD';
    send({ type: 'peer', on: m.on, ...(m.on ? { code } : {}), ref: m.ref });
  });
  admin = await connect(server.url, { adminKey: 'admin-key', keys: memoryKeys() });
});
afterEach(() => { guest?.close(); host?.close(); admin.close(); server.close(); guest = host = undefined; });

test("a guest joins by the code, on a connection of their own that has none of the admin's keys", async () => {
  host = await hostPeers(admin, { Peer: FakePeer });
  await until(() => host.state === 'open');
  assert.equal(host.code, code);
  guest = await connectByCode('k7qm2xhd9trw4bnc', { Peer: FakePeer, name: 'Ben', reconnect: false });
  assert.deepEqual([guest.player.name, guest.admin, host.guests], ['Ben', false, 1]);
  const hello = server.got.filter(m => m.type === 'hello').at(-1);
  assert.deepEqual([hello.code, hello.adminKey], ['k7qm2xhd9trw4bnc', undefined]);
  server.on('listDecks', (m, send) => send({ type: 'decks', decks: ['x'.repeat(20_000)], ref: m.ref }));
  assert.equal((await guest.request('listDecks')).decks[0].length, 20_000);
  const closed = new Promise(done => guest.once('closed', done));
  host.close();
  assert.equal((await closed).code, 'closed');
});

test('a wrong code says so', async () => {
  await assert.rejects(connectByCode('0000-0000-0000-0000', { Peer: FakePeer }), { code: 'unreachable', message: /Nobody answers to that code/ });
});

test("the server's no reaches the guest", async () => {
  host = await hostPeers(admin, { Peer: FakePeer });
  await until(() => host.state === 'open');
  server.on('hello', (m, send, ws) => { send({ type: 'error', code: 'banned', message: 'You were banned.', ref: m.ref }); ws.close(); });
  await assert.rejects(connectByCode(code, { Peer: FakePeer }), { code: 'banned' });
});

test('a new code lets in new guests only, and keeps those who are there', async () => {
  host = await hostPeers(admin, { Peer: FakePeer });
  await until(() => host.state === 'open');
  guest = await connectByCode(code, { Peer: FakePeer });
  const old = code;
  server.send({ type: 'peer', on: true, code: 'AAAA-BBBB-CCCC-DDDD' });
  await until(() => host.code === 'AAAA-BBBB-CCCC-DDDD' && host.state === 'open');
  assert.equal((await guest.request('ready', { ready: true })).type, 'done', 'still connected');
  const other = await connectByCode(host.code, { Peer: FakePeer });
  assert.equal(host.guests, 2);
  other.close();
  assert.notEqual(old, host.code);
});

test("a second page of the admin's leaves the guests to the first", async () => {
  host = await hostPeers(admin, { Peer: FakePeer });
  await until(() => host.state === 'open');
  const second = await hostPeers(admin, { Peer: FakePeer });
  await until(() => second.state === 'elsewhere');
  assert.match(second.problem, /Another page/);
  second.close();
  await host.turnOff();
  assert.deepEqual([host.state, server.got.at(-1).on], ['off', false]);
});

test('only an admin can host', async () => {
  const player = await connect(server.url, { keys: memoryKeys() });
  await assert.rejects(hostPeers(player, { Peer: FakePeer }), { code: 'notAllowed' });
  player.close();
});
