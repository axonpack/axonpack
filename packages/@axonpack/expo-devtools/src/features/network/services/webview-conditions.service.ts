import { networkConditionsStore } from '../stores/network-conditions.store';
import { networkOverridesStore, type NetworkOverride } from '../stores/network-overrides.store';
import { overrideUrlKey } from '../utils/override-url-key.util';

type InjectableWebView = {
  injectJavaScript: (script: string) => void;
};

export const CONDITIONS_GLOBAL = '__axonpackDevtoolsConditions';
export const OVERRIDES_GLOBAL = '__axonpackDevtoolsOverrides';
export const OVERRIDES_PENDING_GLOBAL = '__axonpackDevtoolsOverridesPending';

const registry = new Map<string, InjectableWebView>();
const refCallbacks = new Map<string, (instance: InjectableWebView | null) => void>();
let subscribed = false;

/** Keyed by `overrideUrlKey`, so the page answers a request with one property read. */
function overridesByKey() {
  const byKey: Record<string, Omit<NetworkOverride, 'url'>> = {};
  for (const { url, ...rule } of networkOverridesStore.getSnapshot())
    byKey[overrideUrlKey(url)] = rule;
  return byKey;
}

/** What the page script reads before every request: the conditions and the overrides in force. */
export function buildConditionsScript(): string {
  return `window.${CONDITIONS_GLOBAL} = ${JSON.stringify(networkConditionsStore.resolve())}; window.${OVERRIDES_GLOBAL} = ${JSON.stringify(overridesByKey())}; window.${OVERRIDES_PENDING_GLOBAL} = ${networkOverridesStore.getState().loading};`;
}

function pushTo(webview: InjectableWebView) {
  try {
    webview.injectJavaScript(`${buildConditionsScript()} true;`);
  } catch {}
}

function pushToAll() {
  for (const webview of registry.values()) pushTo(webview);
}

export function pushConditionsToWebView(source: string) {
  const webview = registry.get(source);
  if (webview) pushTo(webview);
}

export function shouldAllowWebViewRequest(): boolean {
  return !networkConditionsStore.resolve().offline;
}

export function getWebViewConditionsRef(source: string) {
  let callback = refCallbacks.get(source);
  if (!callback) {
    callback = (instance: InjectableWebView | null) => {
      if (!instance) {
        registry.delete(source);
        return;
      }
      registry.set(source, instance);
      if (!subscribed) {
        subscribed = true;
        networkConditionsStore.subscribe(pushToAll);
        networkOverridesStore.subscribe(pushToAll);
      }
    };
    refCallbacks.set(source, callback);
  }
  return callback;
}

export function getWebViewUserAgent(): string | undefined {
  return networkConditionsStore.resolve().userAgent ?? undefined;
}
