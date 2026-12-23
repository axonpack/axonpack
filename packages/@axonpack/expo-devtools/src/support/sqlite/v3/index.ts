import { configure } from './configure.client';
import { useSupport } from './stores/sqlite.store';
import type { SQLiteSupportConfig, SQLiteSupportData } from './types/sqlite.type';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { configure, useSupport };
export type {
  SQLiteClientLike,
  SQLiteDatabaseLike,
  SQLiteDatabaseRegistration,
} from './services/query-sqlite.service';
export type { SQLiteSupportConfig, SQLiteSupportData } from './types/sqlite.type';

/**
 * The named exports as one object, so `import SQLiteSupport from` and `import * as SQLiteSupport
 * from` work the same way. Types are named exports only.
 */
const SQLiteSupport = { configure, useSupport } satisfies DevtoolsSupportModule<
  SQLiteSupportConfig | undefined,
  SQLiteSupportData
>;
export default SQLiteSupport;
