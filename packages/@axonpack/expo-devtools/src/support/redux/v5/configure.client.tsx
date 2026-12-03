import { ReduxView } from './components/app/redux-view.component';
import { ReduxPanel } from './components/panel/redux-panel.component';
import { REDUX_AGENT } from './constants/redux-agent.const';
import { reduxStore } from './stores/redux.store';
import type { ReduxAction, ReduxSupportConfig } from './types/redux.type';
import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';

/**
 * Sets the Redux tab up: the tab joins the panel, a `redux` topic joins the `devtools` command line
 * tool, and `redux` joins the Console tab's `>` prompt. Pass the result in the devtools config's
 * `supports`, and add `devtoolsReduxEnhancer()` to your store.
 *
 * Unlike other supports, this one loads no package and checks no version: the enhancer only needs a
 * store with `getState` and `dispatch`, so it can never be missing or on the wrong major. The entry
 * is `v5` because Redux 5 is the version Redux Toolkit 2 uses.
 */
export function configure(config: ReduxSupportConfig = {}): DevtoolsSupport {
  // At configure time, not in a provider: the enhancer reads the lists on every dispatch, and the
  // app's store usually exists before any provider mounts. Nothing records until the start.
  reduxStore.setActionLists({ allow: config.allow ?? [], deny: config.deny ?? [] });
  reduxStore.setPaused(config.disabledByDefault ?? false);
  reduxStore.setEnabled(true);
  return {
    id: 'redux',
    title: 'Redux',
    icon: 'data-object',
    Tab: ReduxView,
    Panel: ReduxPanel,
    topic: REDUX_AGENT,
    context: {
      redux: {
        /** The attached stores' names. `actions` follow the one picked in the tab (all with "All stores"); `state` and `dispatch` use the picked store, or the first. */
        get stores() {
          return reduxStore.getStoreNames();
        },
        /** The picked store, or `null` for all of them. */
        get store() {
          return reduxStore.getPickedStore();
        },
        /** Picks the store the tab, the panel and this prompt show. */
        pick: (name: string | null) => reduxStore.pickStore(name),
        get state() {
          return reduxStore.getCurrentState();
        },
        get actions() {
          const store = reduxStore.getPickedStore();
          const all = reduxStore.getSnapshot();
          return store === null ? all : all.filter((entry) => entry.store === store);
        },
        /** Runs the action through the picked store. Returns an error message, or `null`. */
        dispatch: (action: ReduxAction) => reduxStore.dispatch(action),
      },
    },
  };
}
