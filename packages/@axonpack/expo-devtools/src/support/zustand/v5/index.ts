import { configure, type ZustandSupportConfig } from './configure.client';
import { attachStore, withDevtools } from './services/with-devtools.service';
import { useSupport, type ZustandSupportData } from './stores/zustand.store';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { attachStore, configure, useSupport, withDevtools };
export type { ZustandSupportConfig } from './configure.client';
export type {
  ZustandChangeEntry,
  ZustandStoreLike,
  ZustandStoreOptions,
  ZustandSupportData,
} from './stores/zustand.store';

/**
 * The named exports as one object, so `import ZustandSupport from` and
 * `import * as ZustandSupport from` work the same way. Types are named exports only.
 */
const ZustandSupport = {
  configure,
  useSupport,
  withDevtools,
  attachStore,
} satisfies DevtoolsSupportModule<ZustandSupportConfig | undefined, ZustandSupportData>;
export default ZustandSupport;
