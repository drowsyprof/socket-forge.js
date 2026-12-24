import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { connect, Question } from '../dist/index.js';
import { fakeServer } from './fake.mjs';

let server, forge, seat;
const next = (from, event) => new Promise(r => from.once(event, r));
beforeEach(async () => {
  server = await fakeServer();
  forge = await connect(server.url);
  const seated = next(forge, 'seatChanged');
  server.send({ type: 'seated', table: 2, seat: 1 });
  seat = await seated;
});
afterEach(() => { forge.close(); server.close(); });

const prompt = (seq, more = {}) => ({ type: 'prompt', game: 'g', input: 'InputPassPriority', seq, decision: seq + 10, okEnabled: true, ...more });
const state = (promptSeq, selection) => ({ type: 'state', game: 'g', me: 1, promptSeq, paying: {}, board: { selection } });
const sent = () => { const { ref, ...m } = server.got.at(-1); return m; };

test('decide waits for the board that goes with the prompt, and comes once', async () => {
  const decided = [];
  seat.on('decide', d => decided.push(d.prompt.seq));
  server.send(state(1));
  server.send(prompt(2));
  server.send(state(1));
  server.send(state(2));
  server.send(state(2));
  server.send(prompt(3, { okEnabled: false }));
  server.send(state(3));
  server.send(prompt(4, { okEnabled: false }));
  const last = next(seat, 'decide');
  server.send(state(4, { targets: ['card:5'], chosen: [], actionable: [] }));
  await last;
  assert.deepEqual(decided, [2, 4], 'there was nothing to do in 3');
});

test('clicks go out as the protocol has them', async () => {
  const got = next(seat, 'prompt');
  server.send(prompt(7));
  await got;
  const cases = [
    [() => seat.ok(), { action: 'ok', decision: 17 }],
    [() => seat.cancel(3), { action: 'cancel', decision: 3 }],
    [() => seat.click('player:4'), { action: 'player', id: 4 }],
    [() => seat.clickCard(9), { action: 'card', id: 9 }],
    [() => seat.payWithMana('G'), { action: 'mana', color: 'G' }],
    [() => seat.attackWithEverything(), { action: 'alphaStrike' }],
    [() => seat.yieldUntil('stack'), { action: 'yield', decision: 17, until: 'stack' }],
    [() => seat.yieldUntil({ player: 2, phase: 'MAIN2' }), { action: 'yield', decision: 17, until: 'step', player: 2, phase: 'MAIN2' }],
    [() => seat.alwaysPass('k', false), { action: 'autoYield', key: 'k', on: false }],
  ];
  for (const [click, m] of cases) {
    await click();
    assert.deepEqual(sent(), { type: 'act', ...m });
  }
});

test('a click that comes too late can be left alone, or waited for', async () => {
  server.on('act', (m, send) => send({ type: 'error', code: 'noGame', message: 'No game.', ref: m.ref }));
  seat.ok();
  await assert.rejects(seat.ok(), { code: 'noGame' });
});

test('questions are answered, and taken away', async () => {
  const asked = next(seat, 'question');
  server.send({ type: 'ask', id: 5, kind: 'choose', message: 'Choose', min: 1, max: 1, options: [{ i: 0 }, { i: 1 }] });
  const q = await asked;
  const done = next(seat, 'answered');
  server.on('answer', (m, send) => { send({ type: 'answered', id: m.id }); send({ type: 'done', ref: m.ref }); });
  q.choose([1]);
  assert.equal(await done, q);
  assert.deepEqual(sent(), { type: 'answer', id: 5, value: [1] });
  assert.equal(seat.questions.length, 0);
});

/** A question, and what it sends. */
function ask(data) {
  const out = [];
  return [new Question({ type: 'ask', id: 1, ...data }, v => out.push(v)), out];
}

test('a question takes only the kind of answer it needs', () => {
  const options = [{ i: 0 }, { i: 1 }, { i: 2 }];
  const bad = { code: 'badAnswer' };
  let [q, out] = ask({ kind: 'choose', min: 1, max: 2, options, numbers: { min: 0, max: 9 } });
  assert.throws(() => q.choose([]), bad);
  assert.throws(() => q.choose([1, 1]), bad);
  assert.throws(() => q.choose([3]), bad);
  assert.throws(() => q.confirm(true), bad);
  assert.throws(() => q.chooseNumber(10), bad);
  q.chooseNumber(7);
  assert.deepEqual(out, [{ number: 7 }]);
  assert.throws(() => q.choose([1]), bad, 'once');
  [q, out] = ask({ kind: 'confirm' });
  q.confirm(false);
  assert.deepEqual(out, [[1]]);
  [q, out] = ask({ kind: 'order', options });
  assert.throws(() => q.order([0, 1]), bad);
  q.order([2, 0, 1]);
  assert.deepEqual(out, [[2, 0, 1]]);
  [q, out] = ask({ kind: 'assign', options, amount: 4 });
  assert.throws(() => q.assign([1, 1, 1]), bad);
  assert.throws(() => q.assign('skip'), bad);
  q.assign([4, 0, 0]);
  assert.deepEqual(out, [[4, 0, 0]]);
  [q, out] = ask({ kind: 'reveal' });
  q.done();
  assert.deepEqual(out, [[]]);
});
