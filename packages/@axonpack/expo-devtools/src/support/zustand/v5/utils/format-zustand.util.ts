import {
  diffState,
  formatStatePath,
  type StateChange,
} from '../../../../core/utils/diff-state.util';
import { testMatch, type Matcher } from '../../../../core/utils/text-search.util';
import type { ZustandChangeEntry } from '../types/zustand.type';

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

/** The rows the search keeps, by store name and changed path, the same on both surfaces. */
export function visibleChanges(
  entries: ZustandChangeEntry[],
  matcher: Matcher | null,
  store: string | null = null
): ZustandChangeEntry[] {
  return entries.filter(
    (entry) =>
      (store === null || entry.store === store) &&
      testMatch(`${entry.store} ${formatChangedPaths(entry)}`, matcher)
  );
}

export function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toTimeString().slice(0, 8);
}
