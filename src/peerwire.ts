// What peer to peer sends over a data channel, without PeerJS itself (peer.ts uses this).
import type { AnyMessage } from './socket.js';

// ---------- Messages in pieces ----------
// A data channel between browsers takes messages of about 16 KB at most, and a game's state is larger.
// So each message goes as pieces: "+" and a piece while more follow, "=" and the last piece.

/** The most UTF-16 units in a piece: at most 15,000 bytes once encoded as UTF-8. */
export const PIECE = 5000;

/** A message's text as pieces to send in order. No piece ends between the halves of a surrogate pair. */
export function pieces(text: string, size = PIECE): string[] {
  const out: string[] = [];
  let i = 0;
  while (text.length - i > size) {
    let end = i + size;
    const c = text.charCodeAt(end - 1);
    if (c >= 0xd800 && c <= 0xdbff) end -= 1;
    out.push('+' + text.slice(i, end));
    i = end;
  }
  out.push('=' + text.slice(i));
  return out;
}

/** Puts pieces together again: give it each piece in order, and it returns a whole message's text or null. */
export function joiner(): (piece: unknown) => string | null {
  let parts: string[] = [];
  return piece => {
    if (typeof piece !== 'string' || !piece) return null;
    parts.push(piece.slice(1));
    if (piece[0] !== '=') return null;
    const text = parts.join('');
    parts = [];
    return text;
  };
}

// ---------- Slow connections ----------

/** The messages that a newer one of the same type makes useless, when they answer nothing. */
const LATEST = new Set(['state', 'prompt', 'lobby', 'lobbies', 'draftPack']);

const latestOf = (text: string): string | null => {
  const m = JSON.parse(text) as AnyMessage;
  return m.ref === undefined && LATEST.has(m.type) ? m.type : null;
};

/**
 * The server's messages on their way to one guest. A data channel takes all it is given and queues it,
 * and a game sends its whole state many times a second, so on a slow connection a guest would fall
 * behind and see every old state in turn. While `busy()` says that the channel is backed up,
 * messages wait here instead, and a new state takes the place of the one that waits.
 */
export function outbox(write: (text: string) => void, busy: () => boolean) {
  const queue: { text: string; latest: string | null }[] = [];
  return {
    push(text: string): void {
      if (!queue.length && !busy()) { write(text); return; }
      const latest = latestOf(text);
      const old = latest === null ? undefined : queue.find(m => m.latest === latest);
      if (old) old.text = text; else queue.push({ text, latest });
    },
    /** Sends what waits, while the channel has room. */
    drain(): void { while (queue.length && !busy()) write(queue.shift()!.text); },
    get waiting(): number { return queue.length; },
  };
}

// ---------- The code ----------

/** A join code as it is compared: capitals, spaces and dashes don't matter, as on the server. */
export const plainCode = (code: string): string => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

/**
 * The PeerJS ID for a join code. PeerJS's server, which many apps share, sees this and not the code.
 */
export const peerId = (code: string): string => `socket-forge-${sha256(`socket-forge ${plainCode(code)}`).slice(0, 40)}`;

/** SHA-256 in hex. Browsers have their own only on secure pages, which a page from a local network isn't. */
export function sha256(text: string): string {
  const data = new TextEncoder().encode(text);
  const padded = new Uint8Array((data.length + 9 + 63) & ~63);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 4, data.length * 8);
  const h = START.slice(), w = new Uint32Array(64);
  const turn = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let at = 0; at < padded.length; at += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) { w[i] = view.getUint32(at + i * 4); continue; }
      const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + (turn(a, 7) ^ turn(a, 18) ^ (a >>> 3)) + w[i - 7] + (turn(b, 17) ^ turn(b, 19) ^ (b >>> 10));
    }
    const v = Array.from(h);
    for (let i = 0; i < 64; i++) {
      const [a, b, c, d, e, f, g, last] = v;
      const t = (last + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + ROUND[i] + w[i]) | 0;
      const u = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      v.splice(0, 8, (t + u) | 0, a, b, c, (d + t) | 0, e, f, g);
    }
    v.forEach((x, i) => { h[i] += x; });
  }
  return Array.from(h, x => x.toString(16).padStart(8, '0')).join('');
}

/** SHA-256's constants: the first 32 bits of the fractions of the primes' square and cube roots. */
const PRIMES = Array.from({ length: 312 }, (_, n) => n).filter(n => n > 1 && Array.from({ length: n }, (_, d) => d).every(d => d < 2 || n % d));
const fraction = (x: number) => ((x - Math.floor(x)) * 2 ** 32) >>> 0;
const START = Uint32Array.from(PRIMES.slice(0, 8), p => fraction(Math.sqrt(p)));
const ROUND = Uint32Array.from(PRIMES.slice(0, 64), p => fraction(Math.cbrt(p)));
