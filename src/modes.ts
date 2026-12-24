import type { ServerMessages } from './protocol.js';

/** A mode that one of the server's extensions adds. */
export type AddedMode = NonNullable<ServerMessages['welcome']['modes']>[number];

/**
 * How well a frontend can play an extension's mode: `built` when it has something made for it, `plain`
 * when it can show everything the mode's players need, and `no` when it can't, so the server
 * wouldn't let its players join.
 *
 * @param supports what the frontend says in `hello.supports`
 * @param builtFor the ids of the modes it has something for
 */
export function modeFit(mode: AddedMode, supports: readonly string[], builtFor: readonly string[] = []): 'built' | 'plain' | 'no' {
  if ((mode.playersNeed ?? []).some(n => !supports.includes(n))) return 'no';
  return builtFor.includes(mode.id) ? 'built' : 'plain';
}
