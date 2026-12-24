#!/usr/bin/env node
// Writes src/protocol.ts, the protocol's types, from Socket Forge's schema files (its `protocol/` folder).
//
//   npm run protocol [-- <Socket Forge's folder>]   Without one: SOCKET_FORGE, or a folder beside this one.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Socket Forge's folder. */
function socketForge() {
  const given = process.argv[2] ?? process.env.SOCKET_FORGE;
  const tried = given ? [given] : [join(root, '../socket-forge')];
  const found = tried.find(f => existsSync(join(f, 'protocol/common.json')));
  if (!found) { console.error(`No Socket Forge in ${tried.join(' or ')}. Give its folder: npm run protocol -- <folder>`); process.exit(1); }
  return found;
}

const typeName = s => s[0].toUpperCase() + s.slice(1);

function comment(text, indent) {
  if (!text) return '';
  const lines = text.replaceAll('*/', '*\\/').split('\n');
  return lines.length === 1 ? `${indent}/** ${lines[0]} */\n` : `${indent}/**\n${lines.map(l => `${indent} *${l ? ` ${l}` : ''}`).join('\n')}\n${indent} */\n`;
}

/** A schema as a TypeScript type. */
export function type(s, indent = '') {
  if (s.$ref) return typeName(s.$ref.split('/').pop());
  if ('const' in s) return JSON.stringify(s.const);
  if (s.enum) return s.enum.map(v => JSON.stringify(v)).join(' | ');
  // A message's own oneOf only says which fields go together, which its description says too.
  if (s.oneOf && !s.properties) return s.oneOf.map(x => type(x, indent)).join(' | ');
  const one = t => ({
    string: 'string', integer: 'number', number: 'number', boolean: 'boolean', null: 'null',
    array: () => { const of = s.items ? type(s.items, indent) : 'unknown'; return / \| /.test(of) && !of.startsWith('{') ? `(${of})[]` : `${of}[]`; },
    object: () => s.properties ? fields(s, indent) : `Record<string, ${s.additionalProperties ? type(s.additionalProperties, indent) : 'unknown'}>`,
  })[t];
  const types = s.type ? [s.type].flat().map(one) : [s.properties ? one('object') : 'unknown'];
  return types.map(t => typeof t === 'function' ? t() : t).join(' | ');
}

function fields(s, indent, skip = []) {
  const inner = `${indent}  `;
  const rows = Object.entries(s.properties).filter(([n]) => !skip.includes(n))
    .map(([n, p]) => `${comment(p.description, inner)}${inner}${/^\w+$/.test(n) ? n : JSON.stringify(n)}${s.required?.includes(n) ? '' : '?'}: ${type(p, inner)};`);
  return rows.length ? `{\n${rows.join('\n')}\n${indent}}` : 'Record<string, never>';
}

/** The whole file, from the schema files' contents. */
export function write(files, version) {
  const defs = files.flatMap(f => Object.entries(f.$defs));
  const out = ['// Written by scripts/protocol.mjs from Socket Forge\'s protocol/ folder. Change the files there, and run npm run protocol here.\n',
    `/** The version of Socket Forge's protocol that these types are for. */\nexport const PROTOCOL = ${version};\n`];
  for (const [name, d] of defs) if (!name.includes('.')) out.push(`${comment(d.description, '')}export type ${typeName(name)} = ${type(d)};\n`);
  const messages = (from, about, ref) => {
    const rows = defs.filter(([n]) => n.startsWith(`${from}.`)).map(([n, d]) => `${comment(d.description, '  ')}  ${n.slice(7)}: ${fields(d, '  ', ref)};`);
    return `/** ${about} */\nexport interface ${typeName(from)}Messages {\n${rows.join('\n')}\n}\n`;
  };
  // Every request has a type and a ref, which the library fills in.
  out.push(messages('client', 'What a client can ask for: each message\'s fields, by its type.', ['type', 'ref']));
  out.push(messages('server', 'What the server sends, by its type.', ['ref']));
  out.push(`/** The type of the message that answers each request. */\nexport interface Answers {\n${defs.filter(([n]) => n.startsWith('client.')).map(([n, d]) => `  ${n.slice(7)}: ${JSON.stringify(d['x-answer'])};`).join('\n')}\n}\n`);
  return out.join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const from = socketForge();
  const java = readFileSync(join(from, 'src/main/java/socketforge/protocol/Schema.java'), 'utf8');
  const areas = java.match(/FILES = List\.of\(([^)]*)\)/)[1].match(/\w+/g);
  const version = readFileSync(join(from, 'src/main/java/socketforge/protocol/Messages.java'), 'utf8').match(/PROTOCOL = (\d+)/)[1];
  writeFileSync(join(root, 'src/protocol.ts'), write(areas.map(a => JSON.parse(readFileSync(join(from, 'protocol', `${a}.json`), 'utf8'))), version));
}
