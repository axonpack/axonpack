import { createAxonStore } from '../../../../core/stores/axon.store';
import { clearSQLiteTable } from '../services/clear-sqlite-table.service';
import {
  listTables,
  openSQLiteDatabase,
  quoteIdentifier,
  readPage,
  runQuery,
  type SQLiteClientLike,
  type SQLiteDatabaseLike,
  type SQLiteDatabaseRegistration,
  type SQLiteResult,
  type SQLiteTable,
} from '../services/query-sqlite.service';

type OpenResult = { db?: SQLiteDatabaseLike; error?: string };

/** A registered database under its label, opened the first time it is asked for. */
export type SQLiteDatabaseEntry = {
  name: string;
  registration: SQLiteDatabaseRegistration;
  open(): Promise<OpenResult>;
};

export type SQLiteState = {
  /**
   * Set at start, and only when the devtools are enabled. The Files tab can add more for the
   * session. Empty hides the tab.
   */
  databases: SQLiteDatabaseEntry[];
  /** `sqlite.client`, which opens a database registered by file name. */
  client: SQLiteClientLike | undefined;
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
  client: undefined,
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

function toEntry(
  registration: SQLiteDatabaseRegistration,
  name: string,
  client: SQLiteClientLike | undefined
): SQLiteDatabaseEntry {
  // Kept for the session once open. A failed open is not, so Refresh tries again.
  let opening: Promise<OpenResult> | undefined;
  return {
    name,
    registration,
    open: () =>
      (opening ??= openSQLiteDatabase(registration, client).then((result) => {
        if (result.error) opening = undefined;
        return result;
      })),
  };
}

// Same name twice would be two identical dropdown rows, so a repeat gets a number, the way Storage
// numbers a repeated store.
function labelFor(name: string, count: number): string {
  return count === 1 ? name : `${name} (${count})`;
}

/**
 * A store rather than view state so the typed query, the open table and the page survive switching
 * tabs, which unmounts the view.
 */
export const sqliteStore = createAxonStore(initial, (set, get) => {
  const openActive = async (): Promise<OpenResult> =>
    (await get().databases[get().activeIndex]?.open()) ?? {};

  async function loadPage() {
    const { table, page } = get();
    const { db } = await openActive();
    if (!db || table === null) return;
    const ticket = ++latestRead;
    set({ loading: true });
    const { total, ...result } = await readPage(db, table, page);
    if (ticket === latestRead) set({ result, total, loading: false });
  }

  async function loadTables() {
    if (!get().databases.length) return;
    const ticket = ++latestRead;
    set({ loading: true });
    const opened = await openActive();
    const { tables, error } = opened.db
      ? await listTables(opened.db, { includeInternal: get().showInternal })
      : { tables: [], error: opened.error };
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
    setDatabases: (registered: SQLiteDatabaseRegistration[], client?: SQLiteClientLike) => {
      const seen = new Map<string, number>();
      const databases = registered.map((entry) => {
        const count = (seen.get(entry.name) ?? 0) + 1;
        seen.set(entry.name, count);
        return toEntry(entry, labelFor(entry.name, count), client);
      });
      // A read still running against the old list must not land on the new one.
      latestRead++;
      set({ ...initial, databases, client });
    },
    /**
     * Adds a database file for the session, opened with `sqlite.client`, and returns its index. A
     * file already on the list, by its open `db` or by the same name and folder, is not added twice.
     */
    addDatabase: (name: string, path: string) => {
      const { databases, client } = get();
      const known = databases.findIndex(
        ({ registration }) =>
          registration.name === name && ('db' in registration || registration.path === path)
      );
      if (known >= 0) return known;
      const count = databases.filter((it) => it.registration.name === name).length + 1;
      set({ databases: [...databases, toEntry({ name, path }, labelFor(name, count), client)] });
      return databases.length;
    },
    /** Whether a database can be opened by file name, which the Files tab's Open needs. */
    hasClient: () => get().client !== undefined,
    selectDatabase: (activeIndex: number) => {
      set({ activeIndex, tables: [], table: null, page: 0, total: 0, query: '', result: null });
      return loadTables();
    },
    /** Whether the app registered any database, which is what shows the tab. */
    hasDatabases: () => get().databases.length > 0,
    /** The open database, opening it first if this is the first read. */
    openActive,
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
      const { query } = get();
      if (!get().databases.length || !query.trim()) return;
      const ticket = ++latestRead;
      set({ table: null, loading: true });
      const { db, error: openError } = await openActive();
      const result = db ? await runQuery(db, query) : { columns: [], rows: [], error: openError };
      if (ticket !== latestRead) return;
      set({ result, loading: false });
      // The query may have created or dropped a table, and the picker should say so.
      if (db && !result.error) {
        const { tables, error } = await listTables(db, { includeInternal: get().showInternal });
        if (!error && ticket === latestRead) set({ tables });
      }
    },
    /** Empties the open table, if `sqlite.allowClear` lets it, and returns SQLite's error if any. */
    clearTable: async () => {
      const { table } = get();
      if (table === null) return undefined;
      const { db, error: openError } = await openActive();
      if (!db) return openError;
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
