import { configure } from './configure.client';
import { devtoolsReduxEnhancer } from './services/redux-enhancer.service';
import { useSupport } from './stores/redux.store';

export { configure, devtoolsReduxEnhancer, useSupport };
export type { ReduxSupportConfig } from './configure.client';
export type { ReduxAction, ReduxActionEntry, ReduxSupportData } from './stores/redux.store';
export type { ActionTypeMatcher } from './utils/action-type-lists.util';
export type { DevtoolsSupport } from '../../../core/stores/supports.store';

/**
 * The named exports as one object, so `import ReduxSupport from` and `import * as ReduxSupport from`
 * work the same way. Types are named exports only.
 */
const ReduxSupport = { configure, devtoolsReduxEnhancer, useSupport };
export default ReduxSupport;
