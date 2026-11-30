import { defineStorageAdapter } from '../../../storage/services/define-adapter.service';
import { networkConditionsStore } from '../../stores/network-conditions.store';
import { networkOverridesStore } from '../../stores/network-overrides.store';
import {
  NETWORK_PERSIST_KEY,
  persistNetwork,
  SAVED_RULES_TIMEOUT_MS,
  savedRulesLoading,
} from '../persist-network.service';

function memoryAdapter(seed?: string) {
  const map = new Map<string, string>(seed ? [[NETWORK_PERSIST_KEY, seed]] : []);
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

const saved = (map: Map<string, string>) => JSON.parse(map.get(NETWORK_PERSIST_KEY) ?? '{}');

// The stores are module singletons, so each test resets them by hand.
beforeEach(() => {
  networkOverridesStore.setState({ overrides: [], persisted: false, loading: false });
  networkConditionsStore.setThrottleId('none');
  networkConditionsStore.setUserAgentId('default');
  networkConditionsStore.setCustomUserAgent('');
});

describe('network persistence', () => {
  it('is off by default: the rules are not marked persisted', () => {
    expect(networkOverridesStore.isPersisted()).toBe(false);
  });

  it('restores saved overrides and conditions at start, and marks the rules persisted', async () => {
    const { adapter } = memoryAdapter(
      JSON.stringify({
        overrides: [{ url: 'https://api.test/a', action: 'block' }],
        conditions: { throttleId: 'offline', userAgentId: 'default' },
      })
    );

    await persistNetwork(adapter);

    expect(networkOverridesStore.isPersisted()).toBe(true);
    expect(networkOverridesStore.find('https://api.test/a')?.action).toBe('block');
    expect(networkConditionsStore.resolve().offline).toBe(true);
  });

  it('keeps a rule set before the load finished over the saved one', async () => {
    const { adapter } = memoryAdapter(
      JSON.stringify({ overrides: [{ url: 'https://api.test/a', action: 'block' }] })
    );
    networkOverridesStore.set({ url: 'https://api.test/a', action: 'respond', status: 201 });

    await persistNetwork(adapter);

    expect(networkOverridesStore.getSnapshot()).toEqual([
      { url: 'https://api.test/a', action: 'respond', status: 201 },
    ]);
  });

  it('keeps a condition changed before the load finished over the saved one', async () => {
    const { adapter } = memoryAdapter(
      JSON.stringify({
        conditions: {
          throttleId: 'offline',
          userAgentId: 'android-chrome',
          customUserAgent: 'saved',
        },
      })
    );
    const loaded = persistNetwork(adapter);
    networkConditionsStore.setThrottleId('slow-3g');
    networkConditionsStore.setCustomUserAgent('mine');

    await loaded;

    const conditions = networkConditionsStore.getState();
    expect(conditions.throttleId).toBe('slow-3g');
    expect(conditions.customUserAgent).toBe('mine');
    // Not touched meanwhile, so the saved choice still comes back.
    expect(conditions.userAgentId).toBe('android-chrome');
  });

  it('leaves the stored rules alone when the read fails', async () => {
    const stored = JSON.stringify({ overrides: [{ url: 'https://api.test/a', action: 'block' }] });
    const map = new Map([[NETWORK_PERSIST_KEY, stored]]);
    const adapter = defineStorageAdapter({
      name: 'broken',
      getAllKeys: () => [...map.keys()],
      getItem: () => {
        throw new Error('locked');
      },
      setItem: (key, text) => map.set(key, text),
    });

    await persistNetwork(adapter);
    networkOverridesStore.set({ url: 'https://api.test/b', action: 'block' });
    networkConditionsStore.setThrottleId('slow-3g');
    await Promise.resolve();

    expect(map.get(NETWORK_PERSIST_KEY)).toBe(stored);
  });

  it('saves every change', async () => {
    const { adapter, map } = memoryAdapter();
    await persistNetwork(adapter);

    networkOverridesStore.set({ url: 'https://api.test/b', action: 'respond', body: '[]' });
    networkConditionsStore.setThrottleId('slow-3g');
    await Promise.resolve();

    expect(saved(map).overrides).toEqual([
      { url: 'https://api.test/b', action: 'respond', body: '[]' },
    ]);
    expect(saved(map).conditions.throttleId).toBe('slow-3g');
  });

  it('starts empty when the saved value is unreadable', async () => {
    const { adapter } = memoryAdapter('not json');

    await persistNetwork(adapter);

    expect(networkOverridesStore.getSnapshot()).toEqual([]);
  });

  it('holds requests while the rules are read, and lets go once they are', async () => {
    const { adapter } = memoryAdapter();

    const loaded = persistNetwork(adapter);
    expect(savedRulesLoading()).toBe(loaded);
    expect(networkOverridesStore.getState().loading).toBe(true);

    await loaded;
    expect(savedRulesLoading()).toBeNull();
    expect(networkOverridesStore.getState().loading).toBe(false);
  });

  it('stops holding requests after the timeout when the store never answers', async () => {
    jest.useFakeTimers();
    try {
      const adapter = defineStorageAdapter({
        name: 'stuck',
        getAllKeys: () => [],
        getItem: () => new Promise<string>(() => {}),
      });

      const loaded = persistNetwork(adapter);
      jest.advanceTimersByTime(SAVED_RULES_TIMEOUT_MS);
      await loaded;

      expect(savedRulesLoading()).toBeNull();
      expect(networkOverridesStore.getState().loading).toBe(false);
    } finally {
      jest.useRealTimers();
    }
  });
});
