import type { SocketForge } from './client.js';
import { Emitter } from './emitter.js';
import type { ClientMessages, ServerMessages } from './protocol.js';

/** A lobby as the server describes it. */
export type LobbyData = ServerMessages['lobby'];
/** What a drafting player sees: the pack to pick from, and what they have picked. */
export type DraftPack = ServerMessages['draftPack'];
/** The cards a player drafted, and the deck they have from them. */
export type DraftedDeck = ServerMessages['draftedDeck'];
/** What an extension's mode tells the player, and asks them. */
export type ModeNotes = ServerMessages['modeNotes'];
/** Something said in a lobby. */
export type ChatLine = ServerMessages['chat'];

/** The events of a `Lobby`. */
export interface LobbyEvents {
  /** Anything in the lobby changed: its players, seats, decks, setup or game. */
  changed: LobbyData;
  /** Someone said something. */
  chat: ChatLine;
  /** In a draft: there is a pack to pick from, or the last pick went through. */
  draftPack: DraftPack;
  /** After a draft: the player's deck is there, or has changed. */
  draftedDeck: DraftedDeck;
  /** The mode's notes to the player or its questions to them changed. */
  modeNotes: ModeNotes;
}

/** The lobby the player is in. Only its leader, and the server's admin, can do what is under "The leader's". */
export class Lobby extends Emitter<LobbyEvents> {
  /** The lobby as it is now. */
  data: LobbyData;
  /** What was said, oldest first: also from before the player came, as far as the server keeps it. */
  readonly chat: ChatLine[] = [];
  /** The player's side of the draft that is going on, or null. */
  draft: DraftPack | null = null;
  /** What the player drafted here, or null. */
  drafted: DraftedDeck | null = null;
  /** What the extension's mode tells the player besides the game. */
  notes: ModeNotes['notes'] = [];
  /** What it asks them, the oldest first. `answer` answers one. */
  questions: ModeNotes['questions'] = [];
  readonly #forge: SocketForge;

  /** The library makes these: see `forge.lobby`. */
  constructor(forge: SocketForge, data: LobbyData) {
    super();
    this.#forge = forge;
    this.data = data;
  }

  /** Its id, for joining it while it is open. */
  get id(): string { return this.data.id; }
  /** Its name. */
  get name(): string { return this.data.name; }
  /** Its invite code. */
  get code(): string { return this.data.code; }
  /** `setup`, `playing`, or `between` two games of a match or two rounds of a tournament. */
  get state(): LobbyData['state'] { return this.data.state; }
  /** Everyone in it. */
  get players(): LobbyData['players'] { return this.data.players; }
  /** Its seats. */
  get seats(): LobbyData['seats'] { return this.data.seats; }
  /** What the extension's mode says about how things stand, or undefined. */
  get status(): LobbyData['status'] { return this.data.status; }
  /** Whether the player is its leader. */
  get leads(): boolean { return this.data.leader === this.#forge.player.id; }

  /** Says something to everyone in the lobby. */
  async say(text: string): Promise<void> { await this.#forge.request('chat', { text }); }
  /** Moves to another seat, or stands up with null. */
  async takeSeat(seat: number | null): Promise<void> { await this.#forge.request('takeSeat', { seat }); }
  /** Chooses the player's deck: a listed deck's id or a decklist. */
  async chooseDeck(deck: ClientMessages['chooseDeck']['deck']): Promise<void> { await this.#forge.request('chooseDeck', { deck }); }
  /** Says that the player is ready to start, or isn't. */
  async ready(ready = true): Promise<void> { await this.#forge.request('ready', { ready }); }
  /** In a draft, picks a card from `draft.pack` by its place there. The error `latePick` means that the time ran out first. */
  async pick(index: number): Promise<void> {
    const { round, pick } = this.draft ?? { round: 1, pick: 1 };
    await this.#forge.request('pickCard', { round, pick, index });
  }
  /** Answers one of the mode's `questions` with the ids of the choices. */
  async answer(question: string, choices: string[]): Promise<void> { await this.#forge.request('answerMode', { question, choices }); }
  /** Leaves the lobby. In a game, that concedes it. */
  async leave(): Promise<void> { await this.#forge.request('leaveLobby'); }

  // ---------- The leader's ----------

  /** Changes the lobby: its name, setup, number of seats, who may join, or its leader. */
  async change(changes: ClientMessages['changeLobby']): Promise<void> { await this.#forge.request('changeLobby', changes); }
  /** Changes a seat: who it is for, its team, or the deck and name of Forge's AI on it. */
  async changeSeat(seat: number, changes: Omit<ClientMessages['changeSeat'], 'seat'>): Promise<void> { await this.#forge.request('changeSeat', { ...changes, seat }); }
  /** Removes a player, who can't come back. */
  async removePlayer(player: string): Promise<void> { await this.#forge.request('removePlayer', { player }); }
  /** Starts what the setup says: a match, a draft or a tournament. Resolves once it has started. */
  async start(): Promise<void> { await this.#forge.request('startGame'); }
  /** Starts the match's next game or the tournament's next round, without waiting for everyone to be ready. */
  async nextGame(): Promise<void> { await this.#forge.request('nextGame'); }
  /** Ends the game as a draw, the match between games, or the whole draft or tournament. */
  async endGame(): Promise<void> { await this.#forge.request('endGame'); }

  /** Connected again: the server says anew what was said and what the mode shows. */
  again(): void {
    this.chat.length = 0;
    this.notes = [];
    this.questions = [];
  }

  /** Takes in a message of the server's. */
  hear(m: LobbyData | ChatLine | DraftPack | DraftedDeck | ModeNotes): void {
    switch (m.type) {
      case 'chat':
        this.chat.push(m);
        this.emit('chat', m);
        break;
      case 'draftPack':
        this.draft = m;
        this.emit('draftPack', m);
        break;
      case 'draftedDeck':
        this.drafted = m;
        this.emit('draftedDeck', m);
        break;
      case 'modeNotes':
        this.notes = m.notes;
        this.questions = m.questions;
        this.emit('modeNotes', m);
        break;
      default:
        this.data = m;
        if (m.state === 'setup') this.draft = null;
        if (!m.drafted) this.drafted = null;
        this.emit('changed', m);
    }
  }
}
