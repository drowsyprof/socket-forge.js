import { SocketForgeError } from './error.js';
import type { Card, Option, ServerMessages } from './protocol.js';

/** A question as the server sends it. */
export type QuestionData = ServerMessages['ask'];
/** What a question asks for. */
export type QuestionKind = QuestionData['kind'];

/**
 * A question Forge asks a seat: choose targets or modes, confirm, order cards, assign damage,
 * type a name. Forge's game waits until it is answered. Answer it with the method for its `kind`.
 */
export class Question {
  /** The question as Forge sent it. */
  readonly data: QuestionData;
  #send: (value: unknown) => void;
  #answered = false;

  /** The library makes these: see `seat.on('question')`. */
  constructor(data: QuestionData, send: (value: unknown) => void) {
    this.data = data;
    this.#send = send;
  }

  /** The question's id. */
  get id(): number { return this.data.id; }
  /** What the question asks for. Answer with the method for it. */
  get kind(): QuestionKind { return this.data.kind; }
  /** Forge's text for the question. */
  get message(): string { return this.data.message ?? ''; }
  /** The options, in index order. */
  get options(): Option[] { return this.data.options ?? []; }
  /** The fewest options a `choose` answer may pick. */
  get min(): number { return this.data.min ?? 1; }
  /** The most options a `choose` answer may pick. */
  get max(): number { return this.data.max ?? 1; }
  /** Why the previous answer was refused, when this question asks again. */
  get error(): string | undefined { return this.data.error; }
  /** The card the question is about, when there is one. */
  get card(): Card | undefined { return this.data.card; }
  /** Whether this question has been answered from here. */
  get answered(): boolean { return this.#answered; }

  /** `choose`: the indexes of the options picked, between `min` and `max` of them. */
  choose(indexes: number[]): void {
    this.#expect('choose');
    this.#checkIndexes(indexes);
    if (indexes.length < this.min || indexes.length > this.max) throw new SocketForgeError(`Choose ${this.min === this.max ? this.min : `${this.min} to ${this.max}`}.`, 'badAnswer');
    this.#answer(indexes);
  }

  /** `choose` with `numbers`: any whole number in the question's range, as Forge's number box takes it. */
  chooseNumber(n: number): void {
    this.#expect('choose');
    const r = this.data.numbers;
    if (!r) throw new SocketForgeError('This question takes one of its options, not any number.', 'badAnswer');
    if (!Number.isInteger(n) || n < r.min || n > r.max) throw new SocketForgeError(`Choose a whole number from ${r.min} to ${r.max}.`, 'badAnswer');
    this.#answer({ number: n });
  }

  /** `confirm`: yes or no. */
  confirm(yes: boolean): void {
    this.#expect('confirm');
    this.#answer([yes ? 0 : 1]);
  }

  /** `option`: the index of the button picked. */
  pick(index: number): void {
    this.#expect('option');
    this.#checkIndexes([index]);
    this.#answer([index]);
  }

  /** `order`: every option's index, in the new order, top first. */
  order(indexes: number[]): void {
    this.#expect('order');
    this.#checkIndexes(indexes);
    if (indexes.length !== this.options.length) throw new SocketForgeError('Put every option in the order.', 'badAnswer');
    this.#answer(indexes);
  }

  /**
   * `assign`: an amount for each option, in option order, adding up to `data.amount`. `'skip'` when
   * `data.maySkip` (Forge asks again later). Forge's own damage rules (lethal damage before the
   * next blocker) are the app's to check: see `data.rules`.
   */
  assign(amounts: number[] | 'skip'): void {
    this.#expect('assign');
    if (amounts === 'skip') {
      if (!this.data.maySkip) throw new SocketForgeError('This assignment can\'t be skipped.', 'badAnswer');
      this.#answer('skip');
      return;
    }
    if (amounts.length !== this.options.length || amounts.some(a => !Number.isInteger(a) || a < 0)) throw new SocketForgeError('Give one whole amount for each option.', 'badAnswer');
    const total = amounts.reduce((s, a) => s + a, 0);
    if (this.data.amount != null && total !== this.data.amount) throw new SocketForgeError(`Assign all ${this.data.amount}.`, 'badAnswer');
    this.#answer(amounts);
  }

  /** `input`: the text typed, or null to cancel. */
  input(text: string | null): void {
    this.#expect('input');
    this.#answer(text);
  }

  /** `reveal`: the player has looked at the cards. */
  done(): void {
    this.#expect('reveal');
    this.#answer([]);
  }

  /** `sideboard`: for each card of `data.cards`, how many copies go in the main deck. */
  sideboard(counts: number[]): void {
    this.#expect('sideboard');
    this.#answer(counts);
  }

  /**
   * Gives the answer that Forge takes when nobody answers in time. It leaves a choice empty where that is allowed.
   */
  answerDefault(): void { this.#answer('default'); }

  /** Answers with a raw value, as the protocol describes it, for anything the methods above don't cover. */
  answer(value: unknown): void { this.#answer(value); }

  #expect(kind: QuestionKind): void {
    if (this.kind !== kind) throw new SocketForgeError(`This is a ${this.kind} question, not ${kind}.`, 'badAnswer');
  }

  #checkIndexes(indexes: number[]): void {
    const seen = new Set<number>();
    for (const i of indexes) {
      if (!Number.isInteger(i) || i < 0 || i >= this.options.length) throw new SocketForgeError(`There is no option ${i}.`, 'badAnswer');
      if (seen.has(i)) throw new SocketForgeError(`Option ${i} is given twice.`, 'badAnswer');
      seen.add(i);
    }
  }

  #answer(value: unknown): void {
    if (this.#answered) throw new SocketForgeError('This question has already been answered.', 'badAnswer');
    this.#answered = true;
    this.#send(value);
  }
}
