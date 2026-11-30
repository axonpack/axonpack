import type { StorageAdapterDefinition } from '../../storage/services/define-adapter.service';
import {
  networkLogStore,
  type NetworkLogEntry,
  type WebSocketLogEntry,
} from '../stores/network-log.store';

export const NETWORK_LOG_PERSIST_KEY = 'axonpack-devtools:network-log';

/** The newest rows kept, of each kind. Storage is small and slow next to memory. */
export const MAX_PERSISTED_ENTRIES = 200;
/** Characters kept of each request and response body; the rest is cut and said so. */
export const MAX_PERSISTED_BODY = 32_000;
/** Writes are batched, since a busy screen changes the log many times a second. */
const SAVE_DELAY_MS = 1000;

type SavedLog = {
  preserveLog: boolean;
  entries?: NetworkLogEntry[];
  sockets?: WebSocketLogEntry[];
};

function cut(body: string | undefined): string | undefined {
  if (body === undefined || body.length <= MAX_PERSISTED_BODY) return body;
  return `${body.slice(0, MAX_PERSISTED_BODY)}\n… [cut by devtools: ${body.length - MAX_PERSISTED_BODY} more characters]`;
}

function snapshot(): string {
  const preserveLog = networkLogStore.isPreserveLogEnabled();
  if (!preserveLog) return JSON.stringify({ preserveLog } satisfies SavedLog);
  return JSON.stringify({
    preserveLog,
    entries: networkLogStore
      .getSnapshot()
      .slice(0, MAX_PERSISTED_ENTRIES)
      // Progress is a live reading and the initiator a stack of this run's code; neither means
      // anything after a relaunch.
      .map(({ progress: _progress, initiator: _initiator, ...entry }) => ({
        ...entry,
        requestBody: cut(entry.requestBody),
        responseBody: cut(entry.responseBody),
      })),
    sockets: networkLogStore.getWebSocketSnapshot().slice(0, MAX_PERSISTED_ENTRIES),
  } satisfies SavedLog);
}

/**
 * New ids, because every counter starts again at launch and an old row sharing an id with a new
 * request would take that request's updates. Anything still in flight when the app went away never
 * finished, so it is closed the way a page that went away closes its rows.
 */
function asPrevious(saved: SavedLog) {
  return {
    entries: (saved.entries ?? []).map((entry): NetworkLogEntry => {
      const row = { ...entry, id: `previous-${entry.id}`, fromPreviousLaunch: true };
      if (entry.status !== 'pending') return row;
      // A stream ends by closing, so an open one is done rather than failed.
      return entry.eventStream
        ? { ...row, status: 'success' }
        : { ...row, status: 'error', canceled: true, error: 'Canceled' };
    }),
    sockets: (saved.sockets ?? []).map((entry): WebSocketLogEntry => ({
      ...entry,
      id: `previous-${entry.id}`,
      fromPreviousLaunch: true,
      ...(entry.status === 'connecting' || entry.status === 'open'
        ? { status: 'closed', closeCode: 1001, closeReason: 'App closed' }
        : null),
    })),
  };
}

/**
 * With Preserve log on, the Network tab's rows outlive a relaunch: read back at start, marked as
 * from a previous launch, and saved again as they change. With it off, nothing is saved and the next
 * launch starts empty. The choice itself is saved too, so it sticks.
 */
export async function persistNetworkLog(adapter: StorageAdapterDefinition): Promise<void> {
  let text: string | null | undefined;
  try {
    ({ text } = await adapter.getItem(NETWORK_LOG_PERSIST_KEY));
  } catch {
    // The last launch's log may still be in there. Writing now would replace it with this one's.
    return;
  }
  try {
    const saved = text ? (JSON.parse(text) as SavedLog) : null;
    if (saved && typeof saved.preserveLog === 'boolean') {
      networkLogStore.setPreserveLog(saved.preserveLog);
      if (saved.preserveLog) networkLogStore.restore(asPrevious(saved));
    }
  } catch {}

  // ponytail: a save waiting on its delay when the app dies is lost, so the last second of rows may
  // not come back. Shorten SAVE_DELAY_MS if that matters more than write traffic.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => {
    timer = undefined;
    adapter.setItem?.(NETWORK_LOG_PERSIST_KEY, snapshot(), 'string').catch(() => {});
  };
  networkLogStore.subscribe(() => {
    timer ??= setTimeout(save, SAVE_DELAY_MS);
  });
  save();
}
