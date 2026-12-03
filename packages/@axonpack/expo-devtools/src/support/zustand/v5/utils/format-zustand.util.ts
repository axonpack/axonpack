import {
  diffState,
  formatStatePath,
  type StateChange,
} from '../../../../core/utils/diff-state.util';
import type { ZustandChangeEntry } from '../stores/zustand.store';

const changes = new WeakMap<ZustandChangeEntry, StateChange[]>();

/** What one change did to its store. Worked out once per row, since the row, search and CLI all read it. */
export function changesOf(entry: ZustandChangeEntry): StateChange[] {
  let found = changes.get(entry);
  if (!found) {
    found = diffState(entry.prevState, entry.state);
    changes.set(entry, found);
  }
  return found;
}

/** `count, todos[0]`: the paths one change touched, on one line. Also what a search runs over. */
export function formatChangedPaths(entry: ZustandChangeEntry): string {
  return changesOf(entry)
    .map((change) => formatStatePath(change.path))
    .join(', ');
}

export function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toTimeString().slice(0, 8);
}
