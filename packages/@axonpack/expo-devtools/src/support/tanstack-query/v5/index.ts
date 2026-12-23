import { configure } from './configure.client';
import { useSupport } from './stores/query.store';
import type { TanstackQuerySupportConfig, TanstackQuerySupportData } from './types/query.type';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { configure, useSupport };
export type {
  NamedQueryClient,
  QueryClientLike,
  TanstackQuerySupportConfig,
  TanstackQuerySupportData,
} from './types/query.type';

/**
 * The named exports as one object, so `import TanstackQuerySupport from` and
 * `import * as TanstackQuerySupport from` work the same way. Types are named exports only.
 */
const TanstackQuerySupport = { configure, useSupport } satisfies DevtoolsSupportModule<
  TanstackQuerySupportConfig | undefined,
  TanstackQuerySupportData
>;
export default TanstackQuerySupport;
