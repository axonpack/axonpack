import { createAxonStore } from '../../../core/stores/axon.store';
import { clearSQLiteTable } from '../services/clear-sqlite-table.service';
import {
  listTables,
  quoteIdentifier,
  readPage,
  runQuery,
  type SQLiteDatabaseRegistration,
  type SQLiteResult,
  type SQLiteTable,
} from '../services/query-sqlite.service';

export type SQLiteState = {
  /** Set once, at start, and only when the devtools are enabled. Empty hides the tab. */
  databases: SQLiteDatabaseRegistration[];
  activeIndex: number;
  /** Whether SQLite's own `sqlite_%` tables are listed. Off by default. */
  showInternal: boolean;
  tables: SQLiteTable[];
  /** The table being paged. `null` while the result on screen is the typed query's. */
  table: string | null;
  page: number;
  /** Rows in `table`, for the pager. */
  total: number;
  query: string;
  result: SQLiteResult | null;
  loading: boolean;
};

const initial: SQLiteState = {
  databases: [],
  activeIndex: 0,
  showInternal: false,
  tables: [],
  table: null,
  page: 0,
  total: 0,
  query: '',
  result: null,
  loading: false,
};

const selectAll = (table?: string) => (table ? `SELECT * FROM ${quoteIdentifier(table)}` : '');

/**
 * Bumped by every read. A read that finishes after a newer one started is dropped, or a slow
 * `COUNT(*)` on a big table would land on top of the table picked after it.
 */
let latestRead = 0;

/**
 * A store rather than view state so the typed query, the open table and the page survive switching
 * tabs, which unmounts the view.
 */
export const sqliteStore = createAxonStore(initial, (set, get) => {
  const activeDb = () => get().databases[get().activeIndex]?.db;

  async function loadPage() {
    const { table, page } = get();
    const db = activeDb();
    if (!db || table === null) return;
    const ticket = ++latestRead;
    set({ loading: true });
    const { total, ...result } = await readPage(db, table, page);
    if (ticket === latestRead) set({ result, total, loading: false });
  }

  async function loadTables() {
    const db = activeDb();
    if (!db) return;
    const ticket = ++latestRead;
    set({ loading: true });
    const { tables, error } = await listTables(db, { includeInternal: get().showInternal });
    if (ticket !== latestRead) return;
    if (error) {
      set({ tables, table: null, result: { columns: [], rows: [], error }, loading: false });
      return;
    }
    const { table } = get();
    // Keep the open table across a refresh if it is still there; a query's result is left alone.
    const stillThere = table !== null && tables.some((it) => it.name === table);
    const showingQuery = table === null && get().result !== null;
    set({
      tables,
      table: stillThere || showingQuery ? table : (tables[0]?.name ?? null),
      page: stillThere ? get().page : 0,
      query: stillThere || showingQuery ? get().query : selectAll(tables[0]?.name),
      loading: false,
    });
    await loadPage();
  }

  return {
    // Same name twice would be two identical dropdown rows, so a repeat gets a number, the way
    // Storage numbers a repeated store.
    setDatabases: (registered: SQLiteDatabaseRegistration[]) => {
      const seen = new Map<string, number>();
      const databases = registered.map((entry) => {
        const count = (seen.get(entry.name) ?? 0) + 1;
        seen.set(entry.name, count);
        return count === 1 ? entry : { ...entry, name: `${entry.name} (${count})` };
      });
      // A read still running against the old list must not land on the new one.
      latestRead++;
      set({ ...initial, databases });
    },
    selectDatabase: (activeIndex: number) => {
      set({ activeIndex, tables: [], table: null, page: 0, total: 0, query: '', result: null });
      return loadTables();
    },
    /** Whether the app registered any database, which is what shows the tab. */
    hasDatabases: () => get().databases.length > 0,
    loadTables,
    toggleInternal: () => {
      set({ showInternal: !get().showInternal });
      return loadTables();
    },
    openTable: (table: string) => {
      // The editor follows the pick, so it never says something other than the grid shows, and the
      // last query's error goes at once rather than when the page lands.
      const { result } = get();
      set({ table, page: 0, query: selectAll(table), result: result?.error ? null : result });
      return loadPage();
    },
    setPage: (page: number) => {
      set({ page });
      return loadPage();
    },
    setQuery: (query: string) => set({ query }),
    runQuery: async () => {
      const db = activeDb();
      const { query } = get();
      if (!db || !query.trim()) return;
      const ticket = ++latestRead;
      set({ table: null, loading: true });
      const result = await runQuery(db, query);
      if (ticket !== latestRead) return;
      set({ result, loading: false });
      // The query may have created or dropped a table, and the picker should say so.
      if (!result.error) {
        const { tables, error } = await listTables(db, { includeInternal: get().showInternal });
        if (!error && ticket === latestRead) set({ tables });
      }
    },
    /** Empties the open table, if `sqlite.allowClear` lets it, and returns SQLite's error if any. */
    clearTable: async () => {
      const db = activeDb();
      const { table } = get();
      if (!db || table === null) return undefined;
      const { error } = await clearSQLiteTable(db, table);
      if (!error) {
        set({ page: 0 });
        await loadPage();
      }
      return error;
    },
    reset: () => {
      latestRead++;
      set(initial, true);
    },
  };
});

export const useSQLiteStore = sqliteStore.useStore;
