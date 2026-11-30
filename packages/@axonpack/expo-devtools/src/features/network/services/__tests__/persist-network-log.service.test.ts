import { defineStorageAdapter } from '../../../storage/services/define-adapter.service';
import { networkLogStore } from '../../stores/network-log.store';
import {
  MAX_PERSISTED_BODY,
  MAX_PERSISTED_ENTRIES,
  NETWORK_LOG_PERSIST_KEY,
  persistNetworkLog,
} from '../persist-network-log.service';

function memoryAdapter(seed?: object) {
  const map = new Map<string, string>(
    seed ? [[NETWORK_LOG_PERSIST_KEY, JSON.stringify(seed)]] : []
  );
  return {
    map,
    adapter: defineStorageAdapter({
      name: 'memory',
      getAllKeys: () => [...map.keys()],
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, text) => map.set(key, text),
    }),
  };
}

const saved = (map: Map<string, string>) => JSON.parse(map.get(NETWORK_LOG_PERSIST_KEY) ?? '{}');

function request(id: string, extra: object = {}) {
  return {
    id,
    method: 'GET',
    url: `https://api.test/${id}`,
    status: 'success',
    startedAt: 1,
    ...extra,
  };
}

beforeAll(() => networkLogStore.setEnabled(true));
// Fake timers throughout, and drained after each test: the store notifies once a frame and the
// saves are delayed, so a real timer left behind would outlive the file.
beforeEach(() => {
  jest.useFakeTimers();
  networkLogStore.clear();
  networkLogStore.setPreserveLog(true);
});
afterEach(() => {
  jest.runAllTimers();
  jest.useRealTimers();
});

describe('network log persistence', () => {
  it('restores the saved rows behind this launch’s own, marked and given new ids', async () => {
    networkLogStore.add(request('now') as never);
    const { adapter } = memoryAdapter({
      preserveLog: true,
      entries: [request('1'), request('2', { status: 'pending' })],
      sockets: [
        {
          kind: 'websocket',
          id: 'ws-1',
          method: 'WS',
          socketId: 1,
          url: 'wss://x',
          status: 'open',
          startedAt: 1,
        },
      ],
    });

    await persistNetworkLog(adapter);

    const rows = networkLogStore.getSnapshot();
    expect(rows.map((row) => row.id)).toEqual(['now', 'previous-1', 'previous-2']);
    expect(rows[1]?.fromPreviousLaunch).toBe(true);
    expect(rows[0]?.fromPreviousLaunch).toBeUndefined();
    // Never finished, since the app went away under it.
    expect(rows[2]).toMatchObject({ status: 'error', canceled: true });
    expect(networkLogStore.getWebSocketSnapshot()[0]).toMatchObject({
      id: 'previous-ws-1',
      status: 'closed',
      fromPreviousLaunch: true,
    });
  });

  it('leaves the saved log alone when the read fails', async () => {
    const map = new Map([[NETWORK_LOG_PERSIST_KEY, '{"preserveLog":true,"entries":[]}']]);
    const adapter = defineStorageAdapter({
      name: 'broken',
      getAllKeys: () => [...map.keys()],
      getItem: () => {
        throw new Error('locked');
      },
      setItem: (key, text) => map.set(key, text),
    });

    await persistNetworkLog(adapter);
    networkLogStore.add(request('now') as never);
    jest.advanceTimersByTime(2000);

    expect(map.get(NETWORK_LOG_PERSIST_KEY)).toBe('{"preserveLog":true,"entries":[]}');
  });

  it('restores nothing, and keeps it off, when Preserve log was off', async () => {
    const { adapter } = memoryAdapter({ preserveLog: false, entries: [request('1')] });

    await persistNetworkLog(adapter);

    expect(networkLogStore.getSnapshot()).toEqual([]);
    expect(networkLogStore.isPreserveLogEnabled()).toBe(false);
  });

  it('saves the newest rows with long bodies cut, and nothing once Preserve log is off', async () => {
    const { adapter, map } = memoryAdapter();
    await persistNetworkLog(adapter);

    for (let i = 0; i < MAX_PERSISTED_ENTRIES + 5; i++) {
      networkLogStore.add(
        request(String(i), { responseBody: 'x'.repeat(MAX_PERSISTED_BODY + 10) }) as never
      );
    }
    jest.advanceTimersByTime(2000);

    const rows = saved(map).entries;
    expect(rows).toHaveLength(MAX_PERSISTED_ENTRIES);
    expect(rows[0].id).toBe(String(MAX_PERSISTED_ENTRIES + 4));
    expect(rows[0].responseBody.startsWith('x'.repeat(MAX_PERSISTED_BODY) + '\n…')).toBe(true);
    expect(rows[0].responseBody).toContain('[cut by devtools: 10 more characters]');

    // A reload: this launch's rows are gone, and the saved ones come back.
    networkLogStore.clear();
    await persistNetworkLog(adapter);
    expect(networkLogStore.getSnapshot()).toHaveLength(MAX_PERSISTED_ENTRIES);
    expect(networkLogStore.getSnapshot()[0]?.fromPreviousLaunch).toBe(true);

    networkLogStore.setPreserveLog(false);
    jest.advanceTimersByTime(2000);
    expect(saved(map)).toEqual({ preserveLog: false });
  });
});
