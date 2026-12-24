/**
 * Where a client keeps its keys between visits, so that it comes back as the same player or as the
 * admin. Keys are kept by server, and one server's are never sent to another.
 */
export interface KeyStore {
  /** The key kept for a server, or null. */
  get(server: string, kind: 'player' | 'admin'): string | null;
  /** Keeps a key for a server. */
  set(server: string, kind: 'player' | 'admin', key: string): void;
  /** Forgets a key that its server no longer takes. */
  remove(server: string, kind: 'player' | 'admin'): void;
}

/** Keeps keys in the browser. What `connect` uses there, unless you give another. */
export function browserKeys(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage): KeyStore {
  const name = (server: string, kind: string) => `socket-forge ${kind} key ${server}`;
  return {
    get: (server, kind) => storage.getItem(name(server, kind)),
    set: (server, kind, key) => storage.setItem(name(server, kind), key),
    remove: (server, kind) => storage.removeItem(name(server, kind)),
  };
}

/** Keeps keys until the program ends. */
export function memoryKeys(): KeyStore {
  const keys = new Map<string, string>();
  return {
    get: (server, kind) => keys.get(`${kind} ${server}`) ?? null,
    set: (server, kind, key) => { keys.set(`${kind} ${server}`, key); },
    remove: (server, kind) => { keys.delete(`${kind} ${server}`); },
  };
}

/**
 * The admin key in the page's address (`#admin=...`), as Socket Forge prints it when it starts, or
 * null. It is taken out of the address, so that nobody copies it along with a link.
 */
export function takeAdminKey(): string | null {
  const key = new URLSearchParams(location.hash.slice(1)).get('admin');
  if (key) history.replaceState(history.state, '', location.pathname + location.search);
  return key;
}
