import { createAxonStore } from '../../../core/stores/axon.store';
import {
  listTables,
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
  tables: [],
  table: null,
  page: 0,
  total: 0,
  query: '',
  result: null,
  loading: false,
};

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
    const { tables, error } = await listTables(db);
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
      loading: false,
    });
    await loadPage();
  }

  return {
    setDatabases: (databases: SQLiteDatabaseRegistration[]) => set({ ...initial, databases }),
    selectDatabase: (activeIndex: number) => {
      set({ activeIndex, tables: [], table: null, page: 0, total: 0, result: null });
      return loadTables();
    },
    loadTables,
    openTable: (table: string) => {
      set({ table, page: 0 });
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
        const { tables, error } = await listTables(db);
        if (!error && ticket === latestRead) set({ tables });
      }
    },
    reset: () => set(initial, true),
  };
});

export const useSQLiteStore = sqliteStore.useStore;
