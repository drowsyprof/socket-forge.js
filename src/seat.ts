import type { SocketForge } from './client.js';
import { Emitter } from './emitter.js';
import { Question, type QuestionData } from './question.js';
import type { ClientMessages, ServerMessages } from './protocol.js';
import type { AnyMessage } from './socket.js';

/** The game as a seat sees it. */
export type State = ServerMessages['state'];
/** What Forge asks a seat now. */
export type Prompt = ServerMessages['prompt'];
type Act = ClientMessages['act'];

/** The events of a `Seat`. */
export interface SeatEvents {
  /** The game changed. */
  state: State;
  /** What the buttons and clicks do now changed. */
  prompt: Prompt;
  /**
   * The seat has something to do, and `state` is the board that goes with `prompt`. A program that
   * plays a seat acts here: at `prompt` alone, `seat.state` can still be the board before it.
   */
  decide: { prompt: Prompt; state: State };
  /** Forge asks something, and waits for the answer. */
  question: Question;
  /** A question was answered, here or on another of the player's connections. Take it away. */
  answered: Question;
  /** One of Forge's messages, or `flash` when a click wasn't allowed. */
  notice: ServerMessages['notice'];
  /** Someone rolled dice. */
  dice: ServerMessages['dice'];
  /** A game started at the seat's table. */
  started: ServerMessages['started'];
  /** The game ended. */
  gameOver: ServerMessages['gameOver'];
}

/** The seat the player is on: what they see of the game, and what they do. */
export class Seat extends Emitter<SeatEvents> {
  /** The table's number. */
  readonly table: number;
  /** The seat's number at the table, from 0. */
  readonly index: number;
  /** The latest state, or null before the first. */
  state: State | null = null;
  /** The latest prompt, or null before the first. */
  prompt: Prompt | null = null;
  readonly #forge: SocketForge;
  readonly #questions = new Map<number, Question>();
  /** The `seq` of the prompt that `decide` told of last. */
  #decided: number | undefined;

  /** The library makes these: see `forge.seat`. */
  constructor(forge: SocketForge, table: number, index: number) {
    super();
    this.#forge = forge;
    this.table = table;
    this.index = index;
  }

  /** The questions Forge waits on, oldest first. */
  get questions(): Question[] { return [...this.#questions.values()]; }

  // Each resolves when the server has the click. What it did shows in the next `state` and `prompt`.

  /**
   * The prompt's first button: Pass, Keep, OK, Done... `decision` is the prompt's that it is for, the
   * latest unless given: the server ignores a press for a prompt that has gone.
   */
  ok(decision = this.prompt?.decision): Promise<void> { return this.#act({ action: 'ok', decision }); }
  /** The prompt's second button: Cancel, Mulligan, No... */
  cancel(decision = this.prompt?.decision): Promise<void> { return this.#act({ action: 'cancel', decision }); }
  /** Clicks a card: cast it, play it, activate it, target it, attack or block with it, pay with it. */
  clickCard(id: number): Promise<void> { return this.#act({ action: 'card', id }); }
  /** Clicks a player, to target or attack them. */
  clickPlayer(id: number): Promise<void> { return this.#act({ action: 'player', id }); }
  /** Clicks a spell or ability on the stack. */
  clickStackItem(id: number): Promise<void> { return this.#act({ action: 'stack', id }); }
  /** Clicks one of the prompt's `targets`: `card:57` or `player:2`. */
  click(target: string): Promise<void> {
    const [kind, id] = target.split(':');
    return this.#act({ action: kind as 'card' | 'player', id: Number(id) });
  }
  /** Pays with one mana from the pool. */
  payWithMana(color: NonNullable<Act['color']>): Promise<void> { return this.#act({ action: 'mana', color }); }
  /** Declares everything that can attack as attacking. `ok` then confirms the attack. */
  attackWithEverything(): Promise<void> { return this.#act({ action: 'alphaStrike' }); }
  /** Undoes the last action, where Forge can. */
  undo(): Promise<void> { return this.#act({ action: 'undo' }); }
  /** Passes priority until the end of the turn. */
  passUntilEndOfTurn(decision = this.prompt?.decision): Promise<void> { return this.#act({ action: 'passUntilEndOfTurn', decision }); }
  /** Passes priority until the stack is empty, or until a step of a player's turn. */
  yieldUntil(until: 'stack' | { player: number; phase: NonNullable<Act['phase']> }, decision = this.prompt?.decision): Promise<void> {
    return this.#act({ action: 'yield', decision, ...(until === 'stack' ? { until } : { until: 'step', ...until }) });
  }
  /** Stops passing priority by itself. */
  stopYielding(): Promise<void> { return this.#act({ action: 'yield', until: 'none' }); }
  /** Always passes on an ability, by its `yieldKey` on the stack, or stops doing so. */
  alwaysPass(key: string, on = true): Promise<void> { return this.#act({ action: 'autoYield', key, on }); }
  /** Concedes the game. */
  concede(): Promise<void> { return this.#act({ action: 'concede' }); }

  #act(act: Act): Promise<void> {
    const sent = this.#forge.request('act', act).then(() => {});
    // The game may end as the player clicks. Whoever doesn't wait for the click needn't hear of it.
    sent.catch(() => {});
    return sent;
  }

  /** Connected again: the server sends the open prompt and questions anew. */
  again(): void {
    this.#questions.clear();
    this.#decided = undefined;
  }

  /** Takes in a message of the server's. */
  hear(m: AnyMessage): void {
    switch (m.type) {
      case 'state':
        this.state = m as State;
        this.emit('state', this.state);
        this.#decide();
        break;
      case 'prompt':
        this.prompt = m as Prompt;
        this.emit('prompt', this.prompt);
        this.#decide();
        break;
      case 'ask': {
        const q = new Question(m as QuestionData, value => { this.#forge.request('answer', { id: q.id, value }).catch(() => {}); });
        this.#questions.set(q.id, q);
        this.emit('question', q);
        break;
      }
      case 'answered': {
        const q = this.#questions.get(m.id);
        if (q) { this.#questions.delete(m.id); this.emit('answered', q); }
        break;
      }
      case 'started':
        this.#questions.clear();
        this.#decided = undefined;
        this.emit('started', m as ServerMessages['started']);
        break;
      case 'notice': this.emit('notice', m as ServerMessages['notice']); break;
      case 'dice': this.emit('dice', m as ServerMessages['dice']); break;
      case 'gameOver': this.emit('gameOver', m as ServerMessages['gameOver']); break;
    }
  }

  /** Emits `decide` once for each prompt that is this seat's to answer, when the state that goes with it is here. */
  #decide(): void {
    const { prompt, state } = this;
    if (!prompt || !state || state.promptSeq < prompt.seq || prompt.seq === this.#decided) return;
    if (!prompt.okEnabled && !prompt.cancelEnabled && !state.board.selection?.targets.length) return;
    this.#decided = prompt.seq;
    this.emit('decide', { prompt, state });
  }
}
