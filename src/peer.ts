// Peer to peer, for playing with someone on another server, with no port to open. It needs the `peerjs`
// package, which only apps that import `/peer` have to install.
//
// PeerJS's public server introduces the two computers. Then they talk to each other directly, or
// through its relay when they can't. The admin's page carries each guest to its own server: every
// guest gets a connection of their own there, and this only passes the messages on.
import { connect, type ConnectOptions, type SocketForge } from './client.js';
import { Emitter } from './emitter.js';
import { SocketForgeError } from './error.js';
import { joiner, outbox, peerId, pieces } from './peerwire.js';
import type { SocketLike } from './socket.js';

/** The parts of PeerJS that this uses. */
interface Channel {
  open: boolean;
  /** How many messages PeerJS itself holds back. */
  bufferSize?: number;
  dataChannel?: { bufferedAmount: number };
  send(piece: string): void;
  close(): void;
  on(event: 'open' | 'data' | 'close' | 'error', listener: (value: any) => void): void;
}
interface PeerLike {
  open: boolean;
  disconnected: boolean;
  destroyed: boolean;
  connect(id: string, options: object): Channel;
  reconnect(): void;
  destroy(): void;
  on(event: string, listener: (value: any) => void): void;
  once(event: string, listener: (value: any) => void): void;
  off(event: string, listener: (value: any) => void): void;
}
export interface PeerOptions {
  /** PeerJS's `Peer`, or something that works like it. The `peerjs` package's unless given. */
  Peer?: new (...args: any[]) => PeerLike;
  /** PeerJS's own options, such as a server of your own. */
  peerOptions?: object;
}

const peerClass = async ({ Peer }: PeerOptions): Promise<new (...args: any[]) => PeerLike> => Peer ?? (await import('peerjs')).Peer as never;

/** How long to wait for the other computer, for the next try to register, and between looks at a slow channel, in milliseconds. */
const OPEN_MS = 20_000, RETRY_MS = 10_000, DRAIN_MS = 100;
/** A guest's channel is backed up when more bytes than this wait in it, which is a few states. */
const ROOM = 256 * 1024;

/** What a PeerJS error means for the player. */
function why(error: { type?: string; message?: string } | undefined): string {
  switch (error?.type) {
    case 'peer-unavailable': return "Nobody answers to that code. The server may be closed, or the code is from before it started again.";
    case 'network': case 'server-error': case 'socket-error': case 'socket-closed':
      return "Can't reach PeerJS's server, which connects the two computers. Check the internet connection.";
    case 'browser-incompatible': return "This browser can't make peer connections.";
    case 'unavailable-id': return 'Another page is carrying the peer-to-peer connections.';
    default: return error?.message || 'Peer to peer failed.';
  }
}

// ---------- Joining ----------

/** A connection to the computer behind a join code, in place of a WebSocket. */
class PeerSocket extends EventTarget implements SocketLike {
  #channel: Channel | null = null;
  #peer: PeerLike | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #closed = false;

  constructor(code: string, options: PeerOptions) {
    super();
    this.#timer = setTimeout(() => this.#fail("Couldn't connect. A network between the two computers may block peer connections."), OPEN_MS);
    this.#join(peerId(code), options).catch(e => this.#fail(why(e)));
  }

  async #join(id: string, options: PeerOptions): Promise<void> {
    const Peer = await peerClass(options);
    if (this.#closed) return;
    const peer = this.#peer = new Peer(options.peerOptions ?? {});
    peer.on('error', e => this.#fail(why(e)));
    if (!peer.open) await new Promise(ready => peer.once('open', ready));
    if (this.#closed) return;
    const channel = this.#channel = peer.connect(id, { serialization: 'raw', reliable: true });
    const join = joiner();
    channel.on('open', () => { clearTimeout(this.#timer); this.dispatchEvent(new Event('open')); });
    channel.on('data', piece => { const data = join(piece); if (data !== null) this.dispatchEvent(Object.assign(new Event('message'), { data })); });
    channel.on('close', () => this.close());
    channel.on('error', e => this.#fail(why(e)));
  }

  #fail(message: string): void {
    if (this.#closed) return;
    this.dispatchEvent(Object.assign(new Event('error'), { why: message }));
    this.close();
  }

  send(text: string): void { for (const piece of pieces(text)) this.#channel!.send(piece); }

  close(): void {
    if (this.#closed) return;
    this.#closed = true;
    clearTimeout(this.#timer);
    this.#channel?.close();
    this.#peer?.destroy();
    this.dispatchEvent(new Event('close'));
  }
}

/**
 * The address and the options that connect to the server behind a join code, for `connect` or
 * `new SocketForge`. The address stands for the server where the player's key is kept, and nothing
 * can be loaded from it: take pictures from a server of your own.
 */
export function throughCode(code: string, options: PeerOptions = {}): { url: string; options: Pick<ConnectOptions, 'code' | 'socket'> } {
  return { url: `http://${peerId(code)}.invalid`, options: { code, socket: () => new PeerSocket(code, options) } };
}

/** Connects to someone's server by the join code they gave you. */
export function connectByCode(code: string, { Peer, peerOptions, ...options }: ConnectOptions & PeerOptions = {}): Promise<SocketForge> {
  const through = throughCode(code, { Peer, peerOptions });
  return connect(through.url, { ...options, ...through.options });
}

// ---------- Hosting ----------

/** How hosting goes: `failed` tries again by itself, and `elsewhere` means that another page of the admin's does it. */
export type PeerState = 'starting' | 'open' | 'failed' | 'elsewhere' | 'off';

export interface PeerHostEvents {
  /** Something changed: `code`, `state`, `problem` or `guests`. */
  changed: PeerHost;
}

/** Carries peer-to-peer guests to the admin's server, for as long as the page is open. `hostPeers` makes one. */
export class PeerHost extends Emitter<PeerHostEvents> {
  /** The code for guests to type. It changes when the server starts again. */
  code: string | null = null;
  state: PeerState = 'starting';
  /** What went wrong, in words, or null. */
  problem: string | null = null;
  readonly #forge: SocketForge;
  readonly #options: PeerOptions;
  readonly #guests = new Set<Channel>();
  readonly #stop: (() => void)[] = [];
  /** The last is the code's. The ones before it are there for the guests who came by an earlier code. */
  readonly #peers = new Set<PeerLike>();
  #retry: ReturnType<typeof setTimeout> | undefined;

  /** Use `hostPeers`. */
  constructor(forge: SocketForge, options: PeerOptions) {
    super();
    this.#forge = forge;
    this.#options = options;
    this.#stop.push(
      // Another of the admin's pages turned it off, or asked for a new code.
      forge.on('peer', m => { if (!m.on) this.close(); else if (m.code !== this.code) this.#carry(m.code!); }),
      // The server may have started again, and forgotten the code.
      forge.on('connected', () => this.start().catch(() => {})),
    );
  }

  /** How many guests are connected now. */
  get guests(): number { return this.#guests.size; }

  /** Turns peer to peer on, and carries guests. `hostPeers` does this. */
  async start(): Promise<void> {
    const { code } = await this.#forge.request('peer', { on: true });
    if (this.state !== 'off' && code !== this.code) this.#carry(code!);
  }

  /** Replaces the code, so that the old one lets nobody in any more. Guests who are connected stay. */
  async newCode(): Promise<void> { await this.#forge.request('peer', { on: true, newCode: true }); }

  /** Turns peer to peer off at the server, and lets the guests go. */
  async turnOff(): Promise<void> {
    await this.#forge.request('peer', { on: false });
    this.close();
  }

  /** Stops carrying guests here. The code stays good, for a page that carries them again. */
  close(): void {
    for (const stop of this.#stop.splice(0)) stop();
    clearTimeout(this.#retry);
    this.#destroyPeers();
    this.#guests.clear();
    this.#change('off');
  }

  #change(state: PeerState, problem: string | null = null): void {
    Object.assign(this, { state, problem });
    this.emit('changed', this);
  }

  #destroyPeers(): void {
    for (const peer of this.#peers) peer.destroy();
    this.#peers.clear();
  }

  #carry(code: string): void {
    this.code = code;
    clearTimeout(this.#retry);
    if (!this.#guests.size) this.#destroyPeers();
    this.#change('starting');
    this.#register(code).catch(e => { if (this.code === code) this.#change('failed', why(e)); });
  }

  async #register(code: string): Promise<void> {
    const Peer = await peerClass(this.#options);
    const current = () => this.code === code && this.state !== 'off';
    if (!current()) return;
    const peer = new Peer(peerId(code), this.#options.peerOptions ?? {});
    this.#peers.add(peer);
    const again = () => {
      clearTimeout(this.#retry);
      this.#retry = setTimeout(() => {
        if (!current()) return;
        // Guests who are connected stay so while the page has no connection to PeerJS's server.
        if (this.#guests.size && !peer.destroyed) { if (peer.disconnected) peer.reconnect(); } else this.#carry(code);
      }, RETRY_MS);
    };
    peer.on('open', () => { if (current()) this.#change('open'); });
    peer.on('connection', channel => { if (current()) this.#bridge(channel); else channel.close(); });
    peer.on('disconnected', () => { if (current() && !peer.destroyed) again(); });
    peer.on('error', e => {
      // One guest's connection that fails isn't this page's failure.
      if (!current() || ['peer-unavailable', 'webrtc'].includes(e?.type)) return;
      this.#change(e?.type === 'unavailable-id' ? 'elsewhere' : 'failed', why(e));
      again();
    });
  }

  /** Gives a guest a connection of their own to the server. It adds nothing, so none of the admin's keys can be on it. */
  #bridge(channel: Channel): void {
    const socket = new WebSocket(`${this.#forge.url.replace(/^http/, 'ws')}/ws`);
    const early: string[] = [];
    const join = joiner();
    channel.on('data', piece => {
      const text = join(piece);
      if (text === null) return;
      if (socket.readyState === 1) socket.send(text); else early.push(text);
    });
    socket.onopen = () => { for (const text of early.splice(0)) socket.send(text); };
    const busy = () => (channel.dataChannel?.bufferedAmount ?? 0) > ROOM || (channel.bufferSize ?? 0) > 0;
    const out = outbox(text => { for (const piece of pieces(text)) channel.send(piece); }, busy);
    let timer: ReturnType<typeof setTimeout> | undefined;
    // PeerJS doesn't say when a channel has room again.
    const drain = () => {
      timer = undefined;
      if (!channel.open) return;
      out.drain();
      if (out.waiting) timer = setTimeout(drain, DRAIN_MS);
    };
    socket.onmessage = e => {
      if (!channel.open) return;
      out.push(String(e.data));
      if (out.waiting && !timer) timer = setTimeout(drain, DRAIN_MS);
    };
    const gone = () => { clearTimeout(timer); socket.close(); if (this.#guests.delete(channel)) this.emit('changed', this); };
    socket.onclose = () => {
      // What the server said last, such as why it refused, still has to go out.
      out.drain();
      setTimeout(() => { gone(); channel.close(); }, DRAIN_MS);
    };
    channel.on('close', gone);
    channel.on('error', gone);
    this.#guests.add(channel);
    this.emit('changed', this);
  }
}

/**
 * Lets people join this server by a code, through peer to peer. Only an admin can. It works while the
 * page is open, and calling it again after a reload goes on with the same code.
 */
export async function hostPeers(forge: SocketForge, options: PeerOptions = {}): Promise<PeerHost> {
  if (!forge.admin) throw new SocketForgeError('Only an admin can let people join by a code.', 'notAllowed');
  const host = new PeerHost(forge, options);
  try { await host.start(); } catch (e) { host.close(); throw e; }
  return host;
}
