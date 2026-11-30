import type { StorageAdapterDefinition } from '../../storage/services/define-adapter.service';
import { networkConditionsStore } from '../stores/network-conditions.store';
import { networkOverridesStore, type NetworkOverride } from '../stores/network-overrides.store';

export const NETWORK_PERSIST_KEY = 'axonpack-devtools:network';

type Saved = {
  overrides?: NetworkOverride[];
  conditions?: {
    throttleId?: string;
    customThrottle?: unknown;
    userAgentId?: string;
    customUserAgent?: string;
  };
};

function snapshot(): string {
  const conditions = networkConditionsStore.getState();
  return JSON.stringify({
    overrides: networkOverridesStore.getSnapshot(),
    conditions: {
      throttleId: conditions.throttleId,
      customThrottle: conditions.customThrottle,
      userAgentId: conditions.userAgentId,
      customUserAgent: conditions.customUserAgent,
    },
  } satisfies Saved);
}

function restore(text: string) {
  const saved = JSON.parse(text) as Saved;
  if (Array.isArray(saved.overrides)) {
    // A rule set before the load finished is newer than the saved one for the same URL, so it wins.
    const current = networkOverridesStore.getSnapshot();
    networkOverridesStore.setState({
      overrides: saved.overrides.filter((rule) => typeof rule?.url === 'string'),
    });
    for (const rule of [...current].reverse()) networkOverridesStore.set(rule);
  }
  const conditions = saved.conditions;
  if (!conditions) return;
  if (conditions.customThrottle && typeof conditions.customThrottle === 'object') {
    networkConditionsStore.setCustomThrottle(
      conditions.customThrottle as ReturnType<typeof networkConditionsStore.getCustomThrottle>
    );
  }
  if (typeof conditions.customUserAgent === 'string') {
    networkConditionsStore.setCustomUserAgent(conditions.customUserAgent);
  }
  if (typeof conditions.throttleId === 'string') {
    networkConditionsStore.setThrottleId(
      conditions.throttleId as ReturnType<typeof networkConditionsStore.getThrottleId>
    );
  }
  if (typeof conditions.userAgentId === 'string') {
    networkConditionsStore.setUserAgentId(
      conditions.userAgentId as ReturnType<typeof networkConditionsStore.getUserAgentId>
    );
  }
}

/**
 * Loads the saved overrides and network conditions from `adapter`, then writes them back on every
 * change. The read is async, so a request made before it finishes goes out without the saved rules.
 * A store that fails to read or write leaves the session working as if nothing were persisted.
 */
export async function persistNetwork(adapter: StorageAdapterDefinition): Promise<void> {
  networkOverridesStore.setPersisted(true);
  try {
    const { text } = await adapter.getItem(NETWORK_PERSIST_KEY);
    if (text) restore(text);
  } catch {}

  const save = () => {
    adapter.setItem?.(NETWORK_PERSIST_KEY, snapshot(), 'string').catch(() => {});
  };
  // Only after the load, or the first change would overwrite what was saved before it was read.
  networkOverridesStore.subscribe(save);
  networkConditionsStore.subscribe(save);
  save();
}
