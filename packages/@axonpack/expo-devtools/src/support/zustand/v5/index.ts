import { configure } from './configure.client';
import { attachStore, withDevtools } from './services/with-devtools.service';
import { useSupport } from './stores/zustand.store';
import type { ZustandSupportConfig, ZustandSupportData } from './types/zustand.type';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { attachStore, configure, useSupport, withDevtools };
export type {
  ZustandChangeEntry,
  ZustandStoreLike,
  ZustandStoreOptions,
  ZustandSupportConfig,
  ZustandSupportData,
} from './types/zustand.type';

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
