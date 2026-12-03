import type { AgentTopic } from '../../../../agent/constants/agent-topics.const';
import { formatStatePath, type StateChange } from '../../../../core/utils/diff-state.util';
import { zustandStore } from '../stores/zustand.store';
import { changesOf } from '../utils/format-zustand.util';

/** The diff instead of both whole states: smaller, and `--grep` then matches what changed. */
type ZustandAgentRow = {
  id: string;
  timestamp: number;
  store: string;
  changes: (Omit<StateChange, 'path'> & { path: string })[];
};

function rows(): ZustandAgentRow[] {
  return zustandStore.getSnapshot().map((entry) => ({
    id: entry.id,
    timestamp: entry.timestamp,
    store: entry.store,
    changes: changesOf(entry).map((change) => ({ ...change, path: formatStatePath(change.path) })),
  }));
}

export const ZUSTAND_AGENT: AgentTopic<ZustandAgentRow> = {
  name: 'zustand',
  about: 'changes to the Zustand stores (last 200), newest first, each with its diff',
  rows,
  enabled: () => zustandStore.isActive() && zustandStore.getStoreNames().length > 0,
  off: 'no store uses withDevtools() or attachStore()',
  fields: {
    id: (r) => r.id,
    t: (r) => r.timestamp,
    store: (r) => r.store,
    changed: (r) => r.changes.map((change) => change.path).join(', '),
    changes: (r) => r.changes.length,
  },
  show: ['id', 'store', 'changed'],
};
