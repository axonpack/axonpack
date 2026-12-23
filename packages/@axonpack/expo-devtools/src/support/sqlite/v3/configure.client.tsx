import { SQLiteView } from './components/app/sqlite-view.component';
import { SqlitePanel } from './components/panel/sqlite-panel.component';
import { configureSQLiteClear } from './services/clear-sqlite-table.service';
import { sqliteStore } from './stores/sqlite.store';
import type { SQLiteSupportConfig } from './types/sqlite.type';
import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';

/**
 * Sets the SQLite tab up: the tab joins the panel and the SQLite panel joins React Native DevTools.
 * Pass the result in the devtools config's `supports`.
 *
 * This support loads no package and checks no version: it only calls the databases and the client
 * it was handed, and takes `expo-sqlite` and `react-native-nitro-sqlite` alike by their shape. The
 * entry is `v3` because both drivers open SQLite 3 files.
 */
export function configure(config: SQLiteSupportConfig = {}): DevtoolsSupport {
  sqliteStore.setDatabases([...(config.databases ?? [])], config.client);
  configureSQLiteClear(config.allowClear === true);
  return {
    id: 'sqlite',
    title: 'SQLite',
    icon: 'table-chart',
    Tab: SQLiteView,
    Panel: SqlitePanel,
    openDatabaseFile: config.client
      ? (name, folder) => sqliteStore.selectDatabase(sqliteStore.addDatabase(name, folder))
      : undefined,
  };
}
