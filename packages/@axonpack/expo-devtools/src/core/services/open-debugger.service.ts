import { TurboModuleRegistry, type TurboModule } from 'react-native';

/**
 * React Native's own `DevSettings` native module, looked up by name for the same reason
 * `patch-websocket.service.ts` does: its spec lives under a private path. `openDebugger` is what the
 * dev menu's "Open DevTools" calls, so this asks Metro for the same window with the same device id,
 * which JS has no way to work out for itself. Optional, because older versions do not have it.
 */
type NativeDevSettings = TurboModule & { openDebugger?: () => void };

// Ours first: an intersection's call signatures resolve in order, and TurboModule's returns `{}`.
type NativeSourceCode = { getConstants: () => { scriptURL?: string | null } } & TurboModule;

// A release build compiles the native side to a no-op, so a button there would press to nothing.
const devSettings = __DEV__ ? TurboModuleRegistry.get<NativeDevSettings>('DevSettings') : null;

/**
 * Where this bundle was loaded from. A bundle served by Metro comes over http; one embedded in the
 * app is a file URL, and then there is no server for DevTools to open from even in a debug build.
 */
function bundleUrl(): string | null {
  try {
    const url = TurboModuleRegistry.get<NativeSourceCode>('SourceCode')?.getConstants().scriptURL;
    return typeof url === 'string' && /^https?:\/\//.test(url) ? url : null;
  } catch {
    return null;
  }
}

function servedByMetro(): boolean {
  return bundleUrl() !== null;
}

export const canOpenDebugger = typeof devSettings?.openDebugger === 'function' && servedByMetro();

export function openDebugger() {
  if (!devSettings?.openDebugger) return;

  // Loaded here rather than imported: the tab is only registered in a debug build, and this only
  // runs in one. Optional because a tab package older than `focus` returns nothing from
  // `registerTab`, and then the window simply opens where DevTools chooses.
  const { axonpackTab } =
    require('../../devtools-remote-tab/services/register-tab.service') as typeof import('../../devtools-remote-tab/services/register-tab.service');
  axonpackTab?.focus?.();

  devSettings.openDebugger();
}

let warned = false;

/**
 * Warns once, in a debug build, when Metro isn't wrapped with `withDevtools`. Metro hands the app
 * nothing at start, so this asks for the one file only the wrapped config serves. The route is the
 * tab package's `DEVTOOLS_ROUTE`, which that package does not export.
 */
export function warnIfMetroNotWrapped() {
  const url = bundleUrl();
  if (!__DEV__ || warned || !url) return;
  warned = true;
  fetch(`${new URL(url).origin}/axonpack-rn-devtools-tab/host.js`, { method: 'HEAD' })
    .then((response) => {
      // Expo's dev server answers an unknown path with 200 and its manifest, so the type is the tell.
      if (response.headers.get('content-type')?.includes('javascript')) return;
      console.warn(
        '[devtools] Add withDevtools to metro.config.js to get the React Native DevTools tab: https://axonpack.dev/docs/expo-devtools/quick-start'
      );
    })
    .catch(() => {});
}
