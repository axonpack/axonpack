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

type Choice = ReturnType<typeof networkConditionsStore.getState>;

/** `before` is the conditions as they stood when the read began: a field changed since is kept. */
function restore(text: string, before: Choice) {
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
  const now = networkConditionsStore.getState();
  const untouched = (field: keyof Choice) => now[field] === before[field];
  if (
    untouched('customThrottle') &&
    conditions.customThrottle &&
    typeof conditions.customThrottle === 'object'
  ) {
    networkConditionsStore.setCustomThrottle(conditions.customThrottle as Choice['customThrottle']);
  }
  if (untouched('customUserAgent') && typeof conditions.customUserAgent === 'string') {
    networkConditionsStore.setCustomUserAgent(conditions.customUserAgent);
  }
  if (untouched('throttleId') && typeof conditions.throttleId === 'string') {
    networkConditionsStore.setThrottleId(conditions.throttleId as Choice['throttleId']);
  }
  if (untouched('userAgentId') && typeof conditions.userAgentId === 'string') {
    networkConditionsStore.setUserAgentId(conditions.userAgentId as Choice['userAgentId']);
  }
}

/**
 * How long a request at launch waits for the saved rules. Bounded so an adapter that never answers
 * costs the app this much once, rather than hanging every request.
 */
export const SAVED_RULES_TIMEOUT_MS = 1500;

let rulesLoading: Promise<void> | null = null;

/** Set while the saved rules are being read: the request patches wait on it before matching. */
export function savedRulesLoading(): Promise<void> | null {
  return rulesLoading;
}

/**
 * Loads the saved overrides and network conditions from `adapter`, then writes them back on every
 * change. Requests made meanwhile wait for the load, up to `SAVED_RULES_TIMEOUT_MS`. A store that
 * fails to read is left alone for the session, and one that fails to write is ignored: either way the
 * session works as if nothing were persisted.
 */
export function persistNetwork(adapter: StorageAdapterDefinition): Promise<void> {
  networkOverridesStore.setState({ persisted: true, loading: true });

  const before = networkConditionsStore.getState();
  const ready = (async () => {
    let text: string | null | undefined;
    try {
      ({ text } = await adapter.getItem(NETWORK_PERSIST_KEY));
    } catch {
      // The rules may still be in there. Writing now would replace them with this session's.
      return;
    }
    try {
      if (text) restore(text, before);
    } catch {}
    const save = () => {
      adapter.setItem?.(NETWORK_PERSIST_KEY, snapshot(), 'string').catch(() => {});
    };
    // Only after the load, or the first change would overwrite what was saved before it was read.
    // A load that lands after the timeout still restores, just too late for the first requests.
    networkOverridesStore.subscribe(save);
    networkConditionsStore.subscribe(save);
    save();
  })();

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, SAVED_RULES_TIMEOUT_MS);
  });
  rulesLoading = Promise.race([ready, timeout]).then(() => {
    clearTimeout(timer);
    rulesLoading = null;
    // Also what tells an open page to stop holding its requests, through the push on change.
    networkOverridesStore.setState({ loading: false });
  });
  return rulesLoading;
}
