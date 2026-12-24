import assert from 'node:assert/strict';
import { test } from 'node:test';
import { write } from '../scripts/protocol.mjs';

test('the types are written as the schemas describe them', () => {
  const ref = { $ref: 'common.json#/$defs/ref' };
  const out = write([{ $defs: {
    ref: { type: ['string', 'integer'] },
    deck: { oneOf: [{ type: 'string', description: 'x' }, { type: 'object', properties: { name: { type: 'string', description: 'Its name.' } }, required: ['name'] }] },
    'client.play': { description: 'Plays.', 'x-answer': 'played', type: 'object', properties: { type: { const: 'play' }, ref, decks: { type: 'array', items: { $ref: '#/$defs/deck' } }, how: { type: 'array', items: { enum: ['a', 'b'] } } }, required: ['type', 'decks'] },
    'client.stop': { 'x-answer': 'done', type: 'object', properties: { type: { const: 'stop' }, ref }, required: ['type'] },
    'server.played': { type: 'object', properties: { type: { const: 'played' }, ref, of: { type: 'object', additionalProperties: { type: 'integer' } } }, required: ['type'] },
  } }], 3);
  assert.match(out, /PROTOCOL = 3;/);
  assert.match(out, /export type Ref = string \| number;/);
  assert.match(out, /export type Deck = string \| \{\n {2}\/\*\* Its name\. \*\/\n {2}name: string;\n\};/);
  assert.match(out, /\/\*\* Plays\. \*\/\n {2}play: \{\n {4}decks: Deck\[\];\n {4}how\?: \("a" \| "b"\)\[\];\n {2}\};/);
  assert.match(out, /stop: Record<string, never>;/);
  assert.match(out, /played: \{\n {4}type: "played";\n {4}of\?: Record<string, number>;/);
  assert.match(out, /play: "played";\n {2}stop: "done";/);
});
