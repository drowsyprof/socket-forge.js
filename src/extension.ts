// For writing an extension's program. Import it from `/extension`: a frontend has no use for it.
import { connect, SocketForge } from './client.js';
import { memoryKeys } from './keys.js';
import type { ClientMessages, ServerMessages } from './protocol.js';
import type { Seat } from './seat.js';
import type { SocketLike } from './socket.js';

type About = ServerMessages['askPrepare'];
/** A seat of a game: who plays it, and their name. */
export type GameSeat = About['seats'][number];
/** A game as it is now, with every card shown. */
export type Board = ServerMessages['watchedGame']['board'];
/** A deck's cards. */
export type Decklist = ServerMessages['askDeck']['deck'];
/** How a game starts: what changes about the seats, and the seats that are added. */
export type Prepared = Omit<ClientMessages['answerPrepare'], 'ask' | 'message' | 'ref'>;
/** A card in a game. */
export type Card = ServerMessages['zoneCards']['cards'][number];
/** One of Forge's tokens. */
export type Token = ServerMessages['tokens']['tokens'][number];
/** A lobby that is getting ready to play a mode of the extension's. */
export interface Choosing {
  /** The lobby's id. */
  lobby: string;
  /** The mode's id. */
  mode: string;
  /** How many seats aren't closed. */
  seats: number;
  /** The `data` that `setOptions` last returned for this lobby, or null. */
  data: Record<string, any> | null;
}
/** The options to change, by their ids, and what to get back the next time. */
export type OptionsSet = Omit<ClientMessages['answerOptions'], 'ask' | 'ref'>;
/** What to ask a player. */
export type Asked = Omit<ClientMessages['askPlayer'], 'lobby' | 'to' | 'ref'>;
/** What to tell players. */
export type Note = Omit<ClientMessages['sendNote'], 'lobby' | 'to' | 'ref'>;
type Zone = ClientMessages['zoneCards']['zone'];

/** Throw this where a game is checked or prepared, and it doesn't start. The players read the message. */
export class Refusal extends Error {}

/**
 * A lobby that plays a mode of the extension's, from its leader's start until its games are over.
 * The same object comes to every function of the program, so it can keep things on `state`.
 */
export class ModeGame {
  /** The lobby's id. */
  readonly lobby: string;
  /** The mode's id. */
  mode = '';
  /** The leader's choices. A `deck` option has the deck's cards. */
  options: Record<string, any> = {};
  /** Which game of the series this is, from 1. */
  number = 1;
  /** The id of the game being played, or null before the first. */
  game: string | null = null;
  /** The game's seats. */
  seats: GameSeat[] = [];
  /** The program's own things. They are gone when the program stops: `keep` what has to last. */
  state: Record<string, any> = {};
  /** What the program kept with `keep`. It is there again after a crash. */
  data: Record<string, any> | null = null;
  readonly #forge: SocketForge;
  /** The number of the `askPrepare` that is being answered, or null when the game isn't being got ready. */
  #preparing: number | null = null;
  readonly #open = new Map<string, (choices: string[] | null) => void>();

  /** `extension` makes these. */
  constructor(forge: SocketForge, lobby: string) { this.#forge = forge; this.lobby = lobby; }

  /** Takes in what the server says of the game. */
  update(m: Partial<Pick<ServerMessages['modeGame'], 'lobby' | 'mode' | 'options' | 'number' | 'game' | 'seats' | 'data'>>): this {
    if (m.mode !== undefined) this.mode = m.mode;
    if (m.options) this.options = m.options;
    if (m.number !== undefined) this.number = m.number;
    if (m.game !== undefined) this.game = m.game;
    if (m.seats) this.seats = m.seats;
    if (m.data) this.data = m.data;
    return this;
  }

  /** Notes that the game is being got ready, for `registerCard`, or with null that it no longer is. */
  preparing(ask: number | null): this { this.#preparing = ask; return this; }

  // ---------- Getting it ready ----------

  /**
   * Makes a card for this game, from a script in Forge's card script language. Call it in `prepareGame`:
   * the decks it returns can then have the card, by its name. The next game needs it registered again.
   * With `img`, it is shown with that picture: the `img` of another card, or of a token from `listTokens`.
   */
  async registerCard(script: string, { img }: { img?: string } = {}): Promise<void> {
    if (this.#preparing === null) throw new Error('Cards can be registered only while a game is being prepared.');
    await this.#forge.request('registerCard', { ask: this.#preparing, script, ...(img ? { img } : {}) });
  }

  /** Every token Forge has, to make cards of. They stay the same while the server runs. */
  async listTokens(): Promise<Token[]> { return (await this.#forge.request('listTokens')).tokens; }

  /** Every printing of a token, by its `script`: each with the `img` that `registerCard` takes. */
  async tokenPrintings(script: string) { return (await this.#forge.request('tokenPrintings', { script })).printings; }

  // ---------- What players see ----------

  /** Shows players a note, or changes the one with the same id. `to` is a list of player ids, or everyone. */
  async note(note: Note, to?: string[]): Promise<void> { await this.#forge.request('sendNote', { lobby: this.lobby, ...(to ? { to } : {}), ...note }); }

  /** Asks a player something, and resolves with the ids they chose, or null when they left. */
  async ask(player: string, question: Asked): Promise<string[] | null> {
    const key = `${player} ${question.id}`;
    this.#open.get(key)?.(null);
    const answer = new Promise<string[] | null>(r => this.#open.set(key, r));
    await this.#forge.request('askPlayer', { lobby: this.lobby, to: player, ...question });
    return answer;
  }

  /** Takes in a player's answer. */
  answered(m: ServerMessages['modeAnswer']): void {
    const key = `${m.player} ${m.question}`, done = this.#open.get(key);
    this.#open.delete(key);
    done?.(m.choices);
  }

  /** Sets the line about the mode that everyone sees, or takes it away with null. */
  async status(text: string | null, data?: Record<string, unknown>): Promise<void> { await this.#forge.request('setStatus', { lobby: this.lobby, text, ...(data ? { data } : {}) }); }

  /** Says something in the lobby's chat. */
  async say(name: string, text: string): Promise<void> { await this.#forge.request('sayInLobby', { lobby: this.lobby, name, text }); }

  // ---------- The game ----------

  /** Has the server keep something, so that it is on `data` after a crash. */
  async keep(data: Record<string, unknown>): Promise<void> {
    this.data = data;
    await this.#forge.request('keepData', { lobby: this.lobby, data });
  }

  /** Ends the game with these seats as its winners, or as a draw without any. */
  async end(winners: number[], reason: string): Promise<void> { await this.#forge.request('endModeGame', { game: this.#game(), winners, reason }); }

  /** The cards in a seat's zone, a library's top card first. */
  async zone(seat: number, zone: Zone): Promise<Card[]> { return (await this.#forge.request('zoneCards', { game: this.#game(), seat, zone })).cards; }

  /** Gives a card a script variable that the extension's own cards can test for. */
  async setSVar(card: number, svar: string, value?: string): Promise<void> { await this.#forge.request('setSVar', { game: this.#game(), card, svar, ...(value === undefined ? {} : { value }) }); }

  /** Moves a card to its owner's zone. */
  async moveCard(card: number, zone: Zone): Promise<void> { await this.#forge.request('moveCard', { game: this.#game(), card, zone }); }

  /** Changes a seat's hand size: its maximum now, and what that goes back to. */
  async setHandSize(seat: number, size: { max?: number; starting?: number }): Promise<void> { await this.#forge.request('setHandSize', { game: this.#game(), seat, ...size }); }

  #game(): string {
    if (!this.game) throw new Error('No game has started.');
    return this.game;
  }
}

/** What an extension's program does. Give the functions for what its manifest's `uses` names. */
export interface Program {
  /** `setOptions`: the leader changed an option or the number of seats, or has just chosen the mode. Return the options to change. */
  setOptions?(options: Record<string, any>, choosing: Choosing): OptionsSet | void | Promise<OptionsSet | void>;
  /** `checkDeck`: whether a mode allows a deck. Return why not, or nothing when it does. */
  checkDeck?(deck: Decklist, mode: string, options: Record<string, any>): string | void | Promise<string | void>;
  /** `checkLobby`: whether the game can start. Throw a `Refusal` when it can't. */
  checkLobby?(game: ModeGame): void | Promise<void>;
  /** `prepareGame`: how the game starts. `decks` has each seat's deck. Make cards for it with `game.registerCard`. Throw a `Refusal` when it can't. */
  prepareGame?(game: ModeGame, decks: About['decks']): Prepared | void | Promise<Prepared | void>;
  /** A game is being played. It also comes for a game that went on while the program was away. */
  started?(game: ModeGame): void | Promise<void>;
  /** `beforeFirstTurn`: the game waits until this is done. */
  beforeFirstTurn?(game: ModeGame): void | Promise<void>;
  /** `watchGame`: the game changed. `players` has each seat's player id on the board. */
  watchGame?(game: ModeGame, board: Board, players: number[]): void | Promise<void>;
  /** `playSeat`: plays a seat that the program added. */
  playSeat?(game: ModeGame, seat: Seat, info: GameSeat): void | Promise<void>;
  /** `series`: a game is over. Return whether another follows. */
  gameOver?(game: ModeGame, winners: number[]): boolean | Promise<boolean>;
  /** The lobby has stopped playing the mode. */
  ended?(game: ModeGame): void | Promise<void>;
}

/** Where to connect. The server sets these for a program it starts. */
export interface ExtensionOptions {
  /** The server's address. `SOCKET_FORGE_URL` unless given. */
  url?: string;
  /** The extension's key. `SOCKET_FORGE_EXTENSION_KEY` unless given. */
  key?: string;
  /** Makes the WebSocket, for a connection that isn't one. */
  socket?: (url: string) => SocketLike;
  /** What to do when the connection has closed. Unless given, the program stops, and the server starts it again if it is still there. */
  closed?: () => void;
}

const node = (globalThis as any).process as { env: Record<string, string | undefined>; exit(code: number): never } | undefined;

/**
 * Runs an extension's program: connects to the server that started it, and calls the program's
 * functions when the server asks.
 *
 *     await extension({ prepareGame: () => ({ seats: [{ seat: 0, startingLife: 30 }] }) });
 */
export async function extension(program: Program, options: ExtensionOptions = {}): Promise<SocketForge> {
  const url = (options.url ?? node?.env.SOCKET_FORGE_URL ?? '').replace(/\/ws$/, '');
  const extensionKey = options.key ?? node?.env.SOCKET_FORGE_EXTENSION_KEY;
  if (!url || !extensionKey) throw new Error('An extension\'s program is started by its server. To start it again, use restartExtension or restart the server.');
  const socket = options.socket ? { socket: options.socket } : {};
  const games = new Map<string, ModeGame>();
  /** The seats the program plays now, as `game seat`. */
  const playing = new Set<string>();
  let forge: SocketForge;

  const of = (m: { lobby: string }): ModeGame => {
    let g = games.get(m.lobby);
    if (!g) games.set(m.lobby, (g = new ModeGame(forge, m.lobby)));
    return g.update(m);
  };
  const failed = (what: string, e: unknown) => console.error(`${what} failed:`, e);

  /** Runs a step of a game that can be refused. */
  async function step<T>(what: string, work: () => T | Promise<T>, refused: (message: string) => Promise<unknown>): Promise<T | undefined> {
    try { return await work(); }
    catch (e) {
      if (!(e instanceof Refusal)) failed(what, e);
      await refused(e instanceof Refusal ? e.message : 'The extension has a problem. The server\'s log has the details.');
      return undefined;
    }
  }

  async function playSeats(g: ModeGame): Promise<void> {
    for (const info of g.seats) {
      const key = `${g.game} ${info.seat}`;
      if (info.playedBy !== 'program' || !program.playSeat || playing.has(key)) continue;
      playing.add(key);
      const mine = await connect(url, { extensionKey: extensionKey!, extensionSeat: { game: g.game!, seat: info.seat }, reconnect: false, keys: memoryKeys(), ...socket });
      const seat = mine.seat ?? await new Promise<Seat>(r => { const stop = mine.on('seatChanged', s => { if (s) { stop(); r(s); } }); });
      seat.on('gameOver', () => setTimeout(() => { playing.delete(key); mine.close(); }, 1000));
      await program.playSeat(g, seat, info);
    }
  }

  const heard: { [K in keyof ServerMessages]?: (m: ServerMessages[K]) => Promise<unknown> | unknown } = {
    askOptions: async m => {
      let set: OptionsSet | void = undefined;
      try { set = await program.setOptions?.(m.options, { lobby: m.lobby, mode: m.mode, seats: m.seats, data: m.data ?? null }); }
      finally { await forge.request('answerOptions', { ask: m.ask, ...set }); }
    },
    askDeck: async m => {
      const why = await program.checkDeck?.(m.deck, m.mode, m.options);
      await forge.request('answerDeck', { ask: m.ask, ok: !why, ...(why ? { message: why } : {}) });
    },
    askLobby: m => step('checkLobby', async () => {
      await program.checkLobby?.(of(m));
      await forge.request('answerLobby', { ask: m.ask, ok: true });
    }, message => forge.request('answerLobby', { ask: m.ask, ok: false, message })),
    askPrepare: m => step('prepareGame', async () => {
      // A tournament gets many matches ready at once, so each has a game of its own.
      const game = m.match ? new ModeGame(forge, m.lobby).update(m) : of(m);
      let start: Prepared | void;
      try { start = await program.prepareGame?.(game.preparing(m.ask), m.decks); }
      finally { game.preparing(null); }
      await forge.request('answerPrepare', { ask: m.ask, ...start });
    }, message => forge.request('answerPrepare', { ask: m.ask, message })),
    modeGame: async m => {
      const g = of(m);
      await program.started?.(g);
      await playSeats(g);
    },
    askFirstTurn: async m => {
      try { await program.beforeFirstTurn?.(of(m)); }
      finally { await forge.request('answerFirstTurn', { ask: m.ask }); }
    },
    watchedGame: m => program.watchGame?.(of({ lobby: m.lobby }).update({ game: m.game }), m.board, m.players),
    modeAnswer: m => games.get(m.lobby)?.answered(m),
    askGameOver: async m => {
      let goesOn = false;
      try { goesOn = await program.gameOver?.(of(m), m.winners) ?? false; }
      finally { await forge.request('answerGameOver', { ask: m.ask, goesOn }); }
    },
    modeEnded: async m => {
      const g = games.get(m.lobby);
      games.delete(m.lobby);
      if (g) await program.ended?.(g);
    },
  };

  // The server may ask right after its welcome, before anyone could listen, so listening comes first.
  forge = new SocketForge(url, { extensionKey, reconnect: false, keys: memoryKeys(), ...socket });
  for (const [type, handle] of Object.entries(heard)) {
    forge.on(type as 'message', m => { Promise.resolve().then(() => handle(m as never)).catch(e => failed(type, e)); });
  }
  forge.on('closed', () => { if (options.closed) options.closed(); else node?.exit(1); });
  await forge.open();
  return forge;
}
