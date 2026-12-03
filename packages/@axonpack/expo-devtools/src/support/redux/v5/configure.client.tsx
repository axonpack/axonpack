import { ReduxView } from './components/app/redux-view.component';
import { REDUX_AGENT } from './constants/redux-agent.const';
import { reduxStore, type ReduxAction } from './stores/redux.store';
import type { ActionTypeMatcher } from './utils/action-type-lists.util';
import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';

/** What `configure()` takes: which action types the Redux tab keeps, and whether it starts recording. */
export type ReduxSupportConfig = {
  /**
   * Open the Redux tab with recording paused, so no action is kept until the record button in its
   * toolbar is pressed. Defaults to `false`. The current state is still shown while paused.
   */
  disabledByDefault?: boolean;
  /**
   * Record only these action types. A string matches one type exactly, a RegExp is tested against
   * it. Empty or left out, every type is recorded.
   *
   * ```ts
   * allow: [/^cart\//, 'auth/signedIn']
   * ```
   */
  allow?: ActionTypeMatcher[];
  /**
   * Never record these action types, for the action an app fires dozens of times a second. Wins
   * over `allow`. More can be added from the panel while the app runs.
   *
   * ```ts
   * deny: ['timer/tick', /^analytics\//]
   * ```
   */
  deny?: ActionTypeMatcher[];
};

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
    topic: REDUX_AGENT,
    context: {
      redux: {
        get state() {
          return reduxStore.getCurrentState();
        },
        get actions() {
          return reduxStore.getSnapshot();
        },
        /** Runs the action through the app's store. Returns an error message, or `null`. */
        dispatch: (action: ReduxAction) => reduxStore.dispatch(action),
      },
    },
  };
}
