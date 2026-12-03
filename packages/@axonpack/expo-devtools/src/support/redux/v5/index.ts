import { configure } from './configure.client';
import { devtoolsReduxEnhancer } from './services/redux-enhancer.service';
import { useSupport } from './stores/redux.store';
import type { ReduxSupportConfig, ReduxSupportData } from './types/redux.type';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { configure, devtoolsReduxEnhancer, useSupport };
export type {
  ReduxAction,
  ReduxActionEntry,
  ReduxEnhancerOptions,
  ReduxSupportConfig,
  ReduxSupportData,
} from './types/redux.type';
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
