import { ZustandView } from './components/app/zustand-view.component';
import { ZustandPanel } from './components/panel/zustand-panel.component';
import { ZUSTAND_AGENT } from './constants/zustand-agent.const';
import { zustandStore } from './stores/zustand.store';
import type { ZustandSupportConfig } from './types/zustand.type';
import { parseStatePath } from './utils/set-state-path.util';
import { devtoolsReadyStore } from '../../../core/stores/devtools-ready.store';
import { supportsStore } from '../../../core/stores/supports.store';
import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';

const ID = 'zustand';

/** Starts watching the registered stores once the devtools have started with this support. */
function activateOnStart() {
  const check = () => {
    if (!devtoolsReadyStore.isReady()) return;
    unsubscribe();
    if (supportsStore.getSupports().some(({ id }) => id === ID)) zustandStore.activate();
  };
  const unsubscribe = devtoolsReadyStore.subscribe(check);
  check();
}

/**
 * Sets the Zustand tab up: the tab joins the panel, a `zustand` topic joins the `devtools` command
 * line tool, and `zustand` joins the Console tab's `>` prompt. Pass the result in the devtools
 * config's `supports`, and show stores with `withDevtools()` or `attachStore()`.
 *
 * This support loads no package and checks no version: a store only needs `getState`, `setState`
 * and `subscribe`, so it can never be missing or on the wrong major. The entry is `v5` because that
 * is Zustand's current major.
 */
export function configure(config: ZustandSupportConfig = {}): DevtoolsSupport {
  zustandStore.setPaused(config.disabledByDefault ?? false);
  activateOnStart();
  return {
    id: ID,
    title: 'Zustand',
    icon: 'account-tree',
    Tab: ZustandView,
    Panel: ZustandPanel,
    topic: ZUSTAND_AGENT,
    context: {
      zustand: {
        get stores() {
          return zustandStore.getStoreNames();
        },
        state: (name: string) => zustandStore.getState(name),
        /** `set('cart', 'items[0].qty', 2)`. Returns an error message, or `null`. */
        set: (name: string, path: string, value: unknown) =>
          zustandStore.setValue(name, parseStatePath(path), value),
      },
    },
  };
}
