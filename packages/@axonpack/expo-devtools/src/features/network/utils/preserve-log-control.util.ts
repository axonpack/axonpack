/** Why the Preserve log control is off, shown as its hint in the app and its title in DevTools. */
export const PRESERVE_LOG_NEEDS_PERSIST = 'Needs network.persist in the devtools config';

/**
 * The Preserve log control in both toolbars. It keeps rows across a relaunch, which needs a place
 * to keep them, so without `network.persist` it is shown unticked and disabled, and the log behaves
 * as it always has.
 */
export function preserveLogControl(persisted: boolean, preserveLog: boolean) {
  return {
    checked: persisted && preserveLog,
    disabled: !persisted,
    hint: persisted ? undefined : PRESERVE_LOG_NEEDS_PERSIST,
  };
}
