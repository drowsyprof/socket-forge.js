import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { extension, Refusal } from '../dist/extension.js';
import { connect, modeFit } from '../dist/index.js';
import { fakeServer, lobby } from './fake.mjs';

let server, forge;
beforeEach(async () => { server = await fakeServer(); });
afterEach(() => { forge?.close(); server.close(); });

const run = async program => { forge = await extension(program, { url: `${server.url.replace('http', 'ws')}/ws`, key: 'the-key', closed: () => {} }); };
const sent = async type => {
  for (;;) {
    const m = server.got.find(x => x.type === type && !x.seen);
    if (m) { m.seen = true; const { ref, seen, ...rest } = m; return rest; }
    await new Promise(r => setTimeout(r, 5));
  }
};
const about = { lobby: 'L1', mode: 'house', options: { size: 2 }, number: 1, seats: [{ seat: 0, name: 'Ann', player: 'p1', playedBy: 'player' }] };

test('says hello with the key, and needs one', async () => {
  await run({});
  assert.equal(server.got[0].extensionKey, 'the-key');
  await assert.rejects(extension({}), /started by its server/);
});

test('answers what the server asks, and says why not', async () => {
  await run({
    checkDeck: (deck, mode, options) => (deck.sections.Main.length > options.size ? `Too big for ${mode}.` : undefined),
    checkLobby(game) { throw new Refusal(`Not with ${game.seats[0].name}.`); },
    prepareGame: (game, decks) => ({ seats: [{ seat: 0, startingLife: 30, deck: decks[0] }] }),
  });
  const deck = { sections: { Main: [{ name: 'Forest', count: 1 }] } };
  server.send({ type: 'askDeck', ask: 1, mode: 'house', options: { size: 0 }, deck });
  assert.deepEqual(await sent('answerDeck'), { type: 'answerDeck', ask: 1, ok: false, message: 'Too big for house.' });
  server.send({ type: 'askDeck', ask: 2, mode: 'house', options: { size: 1 }, deck });
  assert.deepEqual(await sent('answerDeck'), { type: 'answerDeck', ask: 2, ok: true });
  server.send({ type: 'askLobby', ask: 3, ...about });
  assert.deepEqual(await sent('answerLobby'), { type: 'answerLobby', ask: 3, ok: false, message: 'Not with Ann.' });
  server.send({ type: 'askPrepare', ask: 4, ...about, decks: ['random'] });
  assert.deepEqual(await sent('answerPrepare'), { type: 'answerPrepare', ask: 4, seats: [{ seat: 0, startingLife: 30, deck: 'random' }] });
});

test('sets the options as the lobby changes', async t => {
  await run({ setOptions: (options, { seats, data }) => (seats > 4 ? null.x : { options: { life: seats * 10 }, data: { before: data?.before ?? options.life } }) });
  const ask = { type: 'askOptions', lobby: 'L1', mode: 'house', options: { life: 5 } };
  server.send({ ...ask, ask: 1, seats: 2 });
  assert.deepEqual(await sent('answerOptions'), { type: 'answerOptions', ask: 1, options: { life: 20 }, data: { before: 5 } });
  server.send({ ...ask, ask: 2, seats: 3, options: { life: 20 }, data: { before: 5 } });
  assert.deepEqual(await sent('answerOptions'), { type: 'answerOptions', ask: 2, options: { life: 30 }, data: { before: 5 } });
  t.mock.method(console, 'error', () => {});
  server.send({ ...ask, ask: 3, seats: 5 });
  assert.deepEqual(await sent('answerOptions'), { type: 'answerOptions', ask: 3 }, 'a mistake leaves them as they are');
});

test('a game keeps what the program puts on it, and asks a player', async () => {
  let ended;
  await run({
    async prepareGame(game) { game.state.first = await game.ask('p1', { id: 'q', title: 'Which?', choices: [{ id: 'a', label: 'A' }] }); },
    async beforeFirstTurn(game) { game.state.cards = await game.zone(0, 'Library'); },
    gameOver: (game, winners) => winners[0] === 0,
    ended: game => { ended = game.state; },
  });
  server.on('zoneCards', (m, send) => send({ type: 'zoneCards', game: m.game, seat: m.seat, zone: m.zone, cards: [{ id: 7 }], ref: m.ref }));
  server.send({ type: 'askPrepare', ask: 1, ...about, decks: [] });
  assert.equal((await sent('askPlayer')).to, 'p1');
  server.send({ type: 'modeAnswer', lobby: 'L1', player: 'p1', question: 'q', choices: ['a'] });
  assert.deepEqual(await sent('answerPrepare'), { type: 'answerPrepare', ask: 1 });
  server.send({ type: 'askFirstTurn', ask: 2, lobby: 'L1', game: 'g1' });
  await sent('answerFirstTurn');
  assert.equal((await sent('zoneCards')).game, 'g1');
  server.send({ type: 'askGameOver', ask: 3, lobby: 'L1', game: 'g1', winners: [0] });
  assert.deepEqual(await sent('answerGameOver'), { type: 'answerGameOver', ask: 3, goesOn: true });
  server.send({ type: 'modeEnded', lobby: 'L1' });
  while (!ended) await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(ended, { first: ['a'], cards: [{ id: 7 }] });
});

test("a tournament's matches are got ready on their own", async () => {
  const games = [];
  await run({ prepareGame: game => { games.push(game); return { seats: [{ seat: 0, startingLife: game.number * 10 }] }; } });
  for (const match of [1, 2]) server.send({ type: 'askPrepare', ask: match, ...about, number: match, match, decks: [] });
  for (const match of [1, 2]) assert.equal((await sent('answerPrepare')).seats[0].startingLife, match * 10);
  assert.notEqual(games[0], games[1]);
});

test('makes cards for the game that is being prepared', async t => {
  t.mock.method(console, 'error', () => {});
  const games = [];
  await run({ async prepareGame(game) {
    games.push(game);
    await new Promise(r => setTimeout(r, 5));
    const [cat] = await game.listTokens();
    const [printing] = await game.tokenPrintings(cat.script);
    await game.registerCard(`Name:Card ${game.number}`, game.number === 1 ? { img: printing.img } : undefined);
  } });
  server.on('tokenPrintings', (m, send) => send({ type: 'tokenPrintings', script: m.script, name: 'Cat', printings: [{ set: 'M19', number: '1', img: 't:cat|M19' }], ref: m.ref }));
  server.on('listTokens', (m, send) => send({ type: 'tokens', tokens: [{ script: 'cat', img: 't:cat' }], ref: m.ref }));
  for (const match of [1, 2]) server.send({ type: 'askPrepare', ask: match + 10, ...about, number: match, match, decks: [] });
  assert.deepEqual(await sent('registerCard'), { type: 'registerCard', ask: 11, script: 'Name:Card 1', img: 't:cat|M19' });
  assert.deepEqual(await sent('registerCard'), { type: 'registerCard', ask: 12, script: 'Name:Card 2' });
  await sent('answerPrepare');
  await sent('answerPrepare');
  await assert.rejects(games[0].registerCard('Name:Late'), /being prepared/);
});

test('a mistake in the program stops the start, and the first turn goes on', async t => {
  const logged = t.mock.method(console, 'error', () => {});
  await run({ prepareGame() { throw new TypeError('oops'); }, beforeFirstTurn() { throw new TypeError('oops'); } });
  server.send({ type: 'askPrepare', ask: 1, ...about, decks: [] });
  assert.match((await sent('answerPrepare')).message, /has a problem/);
  server.send({ type: 'askFirstTurn', ask: 2, lobby: 'L1', game: 'g1' });
  assert.equal((await sent('answerFirstTurn')).ask, 2);
  assert.ok(logged.mock.callCount() >= 1);
});

test('plays the seats it added, each with a connection of its own', async () => {
  let played;
  await run({ playSeat: (game, seat, info) => { played = { seat, info }; } });
  server.on('hello', (m, send) => {
    send({ type: 'welcome', player: { id: 'x', name: 'House' }, playerKey: 'k', admin: false, ref: m.ref });
    send({ type: 'seated', table: 1, seat: m.extensionSeat.seat });
  });
  server.send({ type: 'modeGame', game: 'g1', ...about, seats: [...about.seats, { seat: 1, name: 'House', playedBy: 'program' }] });
  while (!played) await new Promise(r => setTimeout(r, 5));
  assert.equal(played.seat.index, 1);
  assert.equal(played.info.name, 'House');
  assert.deepEqual(server.got.filter(m => m.type === 'hello').at(-1).extensionSeat, { game: 'g1', seat: 1 });
});

test('a lobby has what the mode tells the player and asks them', async () => {
  forge = await connect(server.url);
  server.on('joinLobby', (m, send) => { send(lobby({ status: { text: 'Even' } })); send({ type: 'done', ref: m.ref }); });
  const l = await forge.joinLobby({ id: 'L1' });
  assert.equal(l.status.text, 'Even');
  const heard = new Promise(r => l.once('modeNotes', r));
  server.send({ type: 'modeNotes', lobby: 'L1', notes: [{ id: 'n', title: 'Hush' }], questions: [{ id: 'q', title: 'Which?', choices: [], min: 1, max: 1 }] });
  await heard;
  assert.equal(l.notes[0].title, 'Hush');
  await l.answer('q', ['a']);
  assert.deepEqual((await sent('answerMode')).choices, ['a']);
});

test('how well a mode fits a frontend', () => {
  const mode = { id: 'house', playersNeed: ['notes'] };
  assert.equal(modeFit(mode, []), 'no');
  assert.equal(modeFit(mode, ['notes']), 'plain');
  assert.equal(modeFit(mode, ['notes'], ['house']), 'built');
});
