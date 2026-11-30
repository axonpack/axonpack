import { defineStorageAdapter } from '../../../storage/services/define-adapter.service';
import { networkConditionsStore } from '../../stores/network-conditions.store';
import { networkOverridesStore } from '../../stores/network-overrides.store';
import { NETWORK_PERSIST_KEY, persistNetwork } from '../persist-network.service';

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
  networkOverridesStore.setState({ overrides: [], persisted: false });
  networkConditionsStore.setThrottleId('none');
  networkConditionsStore.setUserAgentId('default');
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
});
