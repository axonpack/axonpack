import { configure, type ReduxSupportConfig } from './configure.client';
import { devtoolsReduxEnhancer } from './services/redux-enhancer.service';
import { useSupport, type ReduxSupportData } from './stores/redux.store';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { configure, devtoolsReduxEnhancer, useSupport };
export type { ReduxSupportConfig } from './configure.client';
export type { ReduxAction, ReduxActionEntry, ReduxSupportData } from './stores/redux.store';
export type { ActionTypeMatcher } from './utils/action-type-lists.util';

/**
 * The named exports as one object, so `import ReduxSupport from` and `import * as ReduxSupport from`
 * work the same way. Types are named exports only.
 */
const ReduxSupport = {
  configure,
  devtoolsReduxEnhancer,
  useSupport,
} satisfies DevtoolsSupportModule<ReduxSupportConfig | undefined, ReduxSupportData>;
export default ReduxSupport;
