import { configure } from './configure.client';
import { attachStore, withDevtools } from './services/with-devtools.service';
import { useSupport } from './stores/zustand.store';

export { attachStore, configure, useSupport, withDevtools };
export type { ZustandSupportConfig } from './configure.client';
export type {
  ZustandChangeEntry,
  ZustandStoreLike,
  ZustandStoreOptions,
  ZustandSupportData,
} from './stores/zustand.store';
export type { DevtoolsSupport } from '../../../core/stores/supports.store';

/**
 * The named exports as one object, so `import ZustandSupport from` and
 * `import * as ZustandSupport from` work the same way. Types are named exports only.
 */
const ZustandSupport = { configure, useSupport, withDevtools, attachStore };
export default ZustandSupport;
