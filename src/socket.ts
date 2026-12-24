import { SocketForgeError } from './error.js';

/** A WebSocket, or something that works like one. Its `error` event can say `why` there is no connection. */
export interface SocketLike {
  send(text: string): void;
  close(): void;
  addEventListener(type: 'open' | 'message' | 'close' | 'error', listener: (e: any) => void): void;
}

/** Any message, before its type is known. */
export type AnyMessage = { type: string; ref?: string | number; [field: string]: any };

interface Waiting { resolve(m: AnyMessage): void; reject(e: Error): void }

/** One connection: sends messages, and gives each answer to whoever asked. */
export class Socket {
  readonly #ws: SocketLike;
  readonly #waiting = new Map<number, Waiting>();
  readonly #opened: Promise<void>;
  #refs = 0;
  #closed = false;
  /** The last error that answered nothing. The server sends one before it closes a connection. */
  lastError: SocketForgeError | null = null;

  constructor(ws: SocketLike, url: string, heard: (m: AnyMessage) => void, closed: () => void) {
    this.#ws = ws;
    this.#opened = new Promise((resolve, reject) => {
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', e => reject(new SocketForgeError(e.why ?? `There is no server at ${url}.`, 'unreachable')));
      ws.addEventListener('close', () => reject(new SocketForgeError(`The server at ${url} closed the connection.`, 'closed')));
    });
    this.#opened.catch(() => {});
    ws.addEventListener('message', e => {
      const m = JSON.parse(String(e.data)) as AnyMessage;
      if (m.type === 'error' && m.ref === undefined) this.lastError = new SocketForgeError(m.message, m.code, m.wait);
      heard(m);
      this.#settle(m);
    });
    ws.addEventListener('close', () => {
      this.#closed = true;
      for (const w of this.#waiting.values()) w.reject(new SocketForgeError('The connection to the server has closed.', 'closed'));
      this.#waiting.clear();
      closed();
    });
  }

  #settle(m: AnyMessage): void {
    const w = this.#waiting.get(Number(m.ref));
    if (!w) return;
    this.#waiting.delete(Number(m.ref));
    if (m.type === 'error') w.reject(new SocketForgeError(m.message, m.code, m.wait));
    else w.resolve(m);
  }

  /** Waits until messages can be sent. */
  opened(): Promise<void> { return this.#opened; }

  send(m: Record<string, unknown>): void {
    if (this.#closed) throw new SocketForgeError('The connection to the server has closed.', 'closed');
    this.#ws.send(JSON.stringify(m));
  }

  /**
   * Sends a message and waits for its answer. An error of the server's rejects. There is no time
   * limit: the server answers every message, and some wait for a person first.
   */
  request(m: Record<string, unknown>): Promise<AnyMessage> {
    return new Promise((resolve, reject) => {
      const ref = ++this.#refs;
      this.send({ ...m, ref });
      this.#waiting.set(ref, { resolve, reject });
    });
  }

  close(): void { this.#ws.close(); }
}
