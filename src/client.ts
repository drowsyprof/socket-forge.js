import { Emitter } from './emitter.js';
import { SocketForgeError } from './error.js';
import { browserKeys, memoryKeys, type KeyStore } from './keys.js';
import { Lobby } from './lobby.js';
import { PROTOCOL, type Answers, type ClientMessages, type ServerMessages } from './protocol.js';
import { Seat } from './seat.js';
import { Socket, type AnyMessage, type SocketLike } from './socket.js';

/** What to say when connecting. Everything is optional but, on a server that needs one, a password or join code. */
export interface ConnectOptions extends Omit<ClientMessages['hello'], 'protocol' | 'playerKey'> {
  /**
   * Where to keep the player key and the admin key between visits. In a browser that is its local
   * storage, unless you give something else, and in Node nothing is kept.
   */
  keys?: KeyStore;
  /** Whether to connect again by itself when the connection is lost. True unless given. */
  reconnect?: boolean;
  /** Makes the WebSocket, for a connection that isn't one. */
  socket?: (url: string) => SocketLike;
}

/** What happens to the connection itself, and to what the player is part of. */
export interface ClientEvents {
  /** Connected again after the connection was lost. The lobby and the seat are the same as before. */
  connected: ServerMessages['welcome'];
  /** The connection was lost, and is being made again. */
  disconnected: void;
  /** The connection is closed for good, and why: null when you closed it. */
  closed: SocketForgeError | null;
  /** The player is in a lobby now, or in none. */
  lobbyChanged: Lobby | null;
  /** The player is on a seat now, or on none. */
  seatChanged: Seat | null;
  /** Any message at all. */
  message: AnyMessage;
}

/** The fields of a request that has none it needs may be left out. */
type Fields<K extends keyof ClientMessages> = Record<string, never> extends ClientMessages[K] ? [fields?: ClientMessages[K]] : [fields: ClientMessages[K]];

/** How long to wait before each try to connect again, in milliseconds. The last goes on. */
const RETRIES = [500, 1000, 2000, 5000];
const CONNECT_TIMEOUT = 30_000;

/**
 * A connection to a Socket Forge server. `connect` makes one.
 *
 * It has an event for each message of the protocol, by its type (`forge.on('lobbies', ...)`), besides
 * the ones in `ClientEvents`.
 */
export class SocketForge extends Emitter<ServerMessages & ClientEvents> {
  /** The server's address. */
  readonly url: string;
  /** What the server said of itself and the player. `loading` is gone once its Forge has loaded (the `forgeLoaded` event). */
  welcome!: ServerMessages['welcome'];
  /** The lobby the player is in, or null. */
  lobby: Lobby | null = null;
  /** The seat the player is on, or null. */
  seat: Seat | null = null;
  readonly #options: ConnectOptions;
  readonly #keys: KeyStore;
  #socket: Socket | null = null;
  #open = false;
  #ended = false;
  /** Welcomed, and not told yet which lobby the player is in, if any. */
  #arriving = false;
  #retry: ReturnType<typeof setTimeout> | undefined;

  /** Use `connect`. */
  constructor(url: string, options: ConnectOptions) {
    super();
    this.url = new URL(url).href.replace(/^ws/, 'http').replace(/\/$/, '');
    this.#options = options;
    this.#keys = options.keys ?? (typeof localStorage === 'undefined' || typeof window === 'undefined' ? memoryKeys() : browserKeys());
  }

  /** Whether the connection is open now. */
  get connected(): boolean { return this.#open; }
  /** The player this connection is for. */
  get player(): ServerMessages['welcome']['player'] { return this.welcome.player; }
  /** Whether the player is the server's admin. */
  get admin(): boolean { return this.welcome.admin; }

  /**
   * Sends any message of the protocol, and resolves with its answer. `type` is the message's type and
   * `fields` its fields, as the protocol describes them. When the server refuses it, this rejects
   * with a `SocketForgeError`.
   */
  async request<K extends keyof ClientMessages>(type: K, ...[fields]: Fields<K>): Promise<ServerMessages[Answers[K]]> {
    if (!this.#open) throw new SocketForgeError('There is no connection to the server.', 'closed');
    return await this.#socket!.request({ ...fields, type }) as ServerMessages[Answers[K]];
  }

  // ---------- Lobbies ----------

  /** The lobbies the player may join. The `lobbies` event tells of every change, while they are in none. */
  async lobbies(): Promise<ServerMessages['lobbies']['lobbies']> { return (await this.request('listLobbies')).lobbies; }

  /** Makes a lobby, with the player as its leader. */
  async createLobby(options: ClientMessages['createLobby'] = {}): Promise<Lobby> {
    await this.request('createLobby', options);
    return this.lobby!;
  }

  /** Joins a lobby: an open one by its `id`, or any by its invite `code`. */
  async joinLobby(which: { id: string } | { code: string }): Promise<Lobby> {
    await this.request('joinLobby', 'id' in which ? { lobby: which.id } : { code: which.code });
    return this.lobby!;
  }

  // ---------- Files ----------

  /** The full address of a file on the server, such as a card's picture. */
  file(path: string): string {
    const at = new URL(path, `${this.url}/`);
    if (this.welcome.filesToken) at.searchParams.set('token', this.welcome.filesToken);
    return at.href;
  }

  // ---------- The connection ----------

  /** Closes the connection. The player's seat stays theirs for a while, for when they connect again. */
  close(): void { this.#end(null); }

  /** Connects and says hello. `connect` and reconnecting use it. */
  async open(): Promise<void> {
    const { keys, reconnect, socket: make, ...hello } = this.#options;
    const url = `${this.url.replace(/^http/, 'ws')}/ws`;
    const ws = make ? make(url) : new WebSocket(url) as SocketLike;
    const socket = new Socket(ws, this.url, m => { if (this.#socket === socket) this.#heard(m); }, () => { if (this.#socket === socket) this.#lost(socket); });
    this.#socket = socket;
    const timer = setTimeout(() => ws.close(), CONNECT_TIMEOUT);
    const adminKey = hello.adminKey ?? this.#keys.get(this.url, 'admin');
    const playerKey = this.#keys.get(this.url, 'player');
    try {
      await socket.opened();
      const w = await socket.request({ ...hello, type: 'hello', protocol: PROTOCOL, ...(adminKey ? { adminKey } : {}), ...(playerKey ? { playerKey } : {}) }) as ServerMessages['welcome'];
      if (adminKey && w.admin) this.#keys.set(this.url, 'admin', adminKey);
    } catch (e) {
      // A kept key that the server doesn't take is an old one.
      if (e instanceof SocketForgeError && e.code === 'notAllowed' && adminKey && !hello.adminKey) this.#keys.remove(this.url, 'admin');
      ws.close();
      throw e;
    } finally { clearTimeout(timer); }
  }

  #lost(socket: Socket): void {
    if (!this.#open) return;
    this.#open = false;
    // The server says why when it closes a connection on purpose.
    const why = socket.lastError;
    if (this.#ended) return;
    if (this.#options.reconnect === false || (why && ['kicked', 'banned'].includes(why.code))) {
      this.#end(why ?? new SocketForgeError('The connection to the server has closed.', 'closed'));
      return;
    }
    this.emit('disconnected', undefined);
    this.#again(0);
  }

  #again(tries: number): void {
    this.#retry = setTimeout(async () => {
      try {
        await this.open();
        this.emit('connected', this.welcome);
      } catch (e) {
        if (this.#ended) return;
        const error = e as SocketForgeError;
        // No server there yet, or it is starting: go on. Any other error is the server's no.
        if (['unreachable', 'closed'].includes(error.code)) this.#again(tries + 1);
        else this.#end(error);
      }
    }, RETRIES[Math.min(tries, RETRIES.length - 1)]);
  }

  #end(why: SocketForgeError | null): void {
    if (this.#ended) return;
    this.#ended = true;
    this.#open = false;
    clearTimeout(this.#retry);
    this.#socket?.close();
    this.emit('closed', why);
  }

  #heard(m: AnyMessage): void {
    switch (m.type) {
      case 'welcome':
        this.welcome = m as ServerMessages['welcome'];
        this.#keys.set(this.url, 'player', this.welcome.playerKey);
        this.#open = true;
        this.#arriving = true;
        break;
      case 'forgeLoaded': {
        const { type: _, loading: __, ...welcome } = { ...this.welcome, ...m } as ServerMessages['welcome'];
        this.welcome = { ...welcome, type: 'welcome' } as ServerMessages['welcome'];
        break;
      }
      case 'seated': this.#sit(m as ServerMessages['seated']); break;
      case 'lobby':
        // The server sends what was said again.
        if (this.#arriving) this.lobby?.again();
        if (this.lobby && this.lobby.id === m.id) this.lobby.hear(m as ServerMessages['lobby']);
        else this.#inLobby(new Lobby(this, m as ServerMessages['lobby']));
        this.#arriving = false;
        break;
      case 'lobbies':
        // The first thing a player in no lobby hears.
        if (this.#arriving && this.lobby) this.#inLobby(null);
        this.#arriving = false;
        break;
      case 'leftLobby': this.#inLobby(null); break;
      case 'chat': case 'draftPack': case 'draftedDeck': case 'modeNotes': this.lobby?.hear(m as ServerMessages['chat' | 'draftPack' | 'draftedDeck' | 'modeNotes']); break;
      default: this.seat?.hear(m);
    }
    this.emit('message', m);
    if (m.type !== 'done' && m.type !== 'error') this.emit(m.type as 'message', m);
  }

  #inLobby(lobby: Lobby | null): void {
    this.lobby = lobby;
    this.emit('lobbyChanged', lobby);
  }

  #sit({ table, seat }: ServerMessages['seated']): void {
    if (table === null || seat === null) {
      if (!this.seat) return;
      this.seat = null;
    } else if (this.seat?.table === table && this.seat.index === seat) {
      this.seat.again();
      return;
    } else this.seat = new Seat(this, table, seat);
    this.emit('seatChanged', this.seat);
  }
}

/**
 * Connects to a Socket Forge server.
 *
 *     const forge = await connect('http://localhost:7171', { app: { name: 'my-app', version: '1.0.0' }, name: 'Ann' });
 */
export async function connect(url: string, options: ConnectOptions = {}): Promise<SocketForge> {
  const forge = new SocketForge(url, options);
  await forge.open();
  return forge;
}
