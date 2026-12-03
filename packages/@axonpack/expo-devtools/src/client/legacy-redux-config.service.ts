import type { DevtoolsSupport } from '../core/types/devtools-support.type';
import type { ReduxSupportConfig } from '../support/redux/v5/types/redux.type';
import { reduxStore } from '../support/redux/v5/stores/redux.store';

export const REDUX_SET_TWICE =
  'The devtools config sets the deprecated `redux` key and also has a Redux support in ' +
  '`supports`. The support is used and the `redux` key is ignored. Move its options into ' +
  '`configure()` from `@axonpack/expo-devtools/support/redux/v5` and drop the key.';

/**
 * The bridge from the deprecated way of setting up the Redux tab (the `redux` config key, or only
 * the main entry's `devtoolsReduxEnhancer()`) to the Redux support. It adds what the support's own
 * `configure()` returns, so both ways run the same code. A Redux support already in `supports`
 * wins. Remove with the `redux` key in the next major.
 */
export function withLegacyRedux(
  supports: DevtoolsSupport[],
  redux: ReduxSupportConfig | undefined
): { supports: DevtoolsSupport[]; error?: string } {
  if (supports.some(({ id }) => id === 'redux')) {
    return { supports, error: redux ? REDUX_SET_TWICE : undefined };
  }
  // Only a store created before the start is seen this way, which is where an app's store lives.
  if (!redux && !reduxStore.isAttached()) return { supports };
  // Required here rather than imported, so an app on neither way never evaluates the tab's code.
  const { configure } =
    require('../support/redux/v5/configure.client') as typeof import('../support/redux/v5/configure.client');
  return { supports: [...supports, configure(redux)] };
}
