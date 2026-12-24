/** Something that went wrong. `code` says what, for a program to act on. */
export class SocketForgeError extends Error {
  /**
   * The server's code, from the table in its protocol (`notReady`, `illegalDeck`...), or one of the
   * library's: `unreachable` (no server there), `closed` (the connection has closed) and `badAnswer`
   * (the answer doesn't fit the question).
   */
  readonly code: string;
  /** With a refused connection: how many seconds to wait before the next try. */
  declare readonly wait?: number;

  constructor(message: string, code: string, wait?: number) {
    super(message);
    this.name = 'SocketForgeError';
    this.code = code;
    if (wait !== undefined) (this as { wait?: number }).wait = wait;
  }
}
