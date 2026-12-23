import { createAxonStore } from '../../../../core/stores/axon.store';

/**
 * The parts of TanStack Query's `QueryClient` the tab uses, typed by shape so this package never
 * imports it. The example app hands a real v5 client to this type, which is what keeps it honest.
 */
export type QueryStateLike = {
  status: string;
  fetchStatus: string;
  data: unknown;
  error: unknown;
  dataUpdatedAt: number;
  errorUpdatedAt: number;
};

export type QueryLike = {
  queryKey: readonly unknown[];
  queryHash: string;
  state: QueryStateLike;
  getObserversCount(): number;
  isStale(): boolean;
  setState(state: Partial<QueryStateLike>): void;
};

export type MutationLike = {
  mutationId: number;
  options: { mutationKey?: readonly unknown[] };
  state: {
    status: string;
    data: unknown;
    error: unknown;
    variables: unknown;
    submittedAt: number;
  };
};

type CacheLike<T> = {
  getAll(): T[];
  subscribe(listener: () => void): () => void;
};

type ExactQueryFilter = { queryKey: readonly unknown[]; exact: boolean };

export type QueryClientLike = {
  getQueryCache(): CacheLike<QueryLike>;
  getMutationCache(): CacheLike<MutationLike>;
  refetchQueries(filters: ExactQueryFilter): Promise<unknown>;
  invalidateQueries(filters: ExactQueryFilter): Promise<unknown>;
  resetQueries(filters: ExactQueryFilter): Promise<unknown>;
  removeQueries(filters: ExactQueryFilter): void;
};

export type ForcedQueryState = 'loading' | 'error';

export type NamedQueryClient = { name: string; client: QueryClientLike };

export type QueryRow = {
  hash: string;
  /** The client the query lives in, which an action on it has to reach. */
  clientName: string;
  client: QueryClientLike;
  query: QueryLike;
  status: string;
  fetchStatus: string;
  /** The later of the last data and the last error, or 0 when neither has arrived yet. */
  updatedAt: number;
  observers: number;
  stale: boolean;
  data: unknown;
  error: unknown;
  forced: ForcedQueryState | null;
};

export type MutationRow = {
  id: number;
  clientName: string;
  key: readonly unknown[] | undefined;
  status: string;
  submittedAt: number;
  variables: unknown;
  data: unknown;
  error: unknown;
};

/**
 * What a forced state replaced, so the toggle can put it back. Keyed by the query object, so a
 * removed query takes its entry with it.
 */
export const forcedQueries = new WeakMap<
  QueryLike,
  { kind: ForcedQueryState; saved: QueryStateLike }
>();

function toQueryRow({ name, client }: NamedQueryClient, query: QueryLike): QueryRow {
  const { state } = query;
  return {
    hash: query.queryHash,
    clientName: name,
    client,
    query,
    status: state.status,
    fetchStatus: state.fetchStatus,
    updatedAt: Math.max(state.dataUpdatedAt, state.errorUpdatedAt),
    observers: query.getObserversCount(),
    stale: query.isStale(),
    data: state.data,
    error: state.error,
    forced: forcedQueries.get(query)?.kind ?? null,
  };
}

function toMutationRow({ name }: NamedQueryClient, mutation: MutationLike): MutationRow {
  const { state } = mutation;
  return {
    id: mutation.mutationId,
    clientName: name,
    key: mutation.options.mutationKey,
    status: state.status,
    submittedAt: state.submittedAt,
    variables: state.variables,
    data: state.data,
    error: state.error,
  };
}

type QueryStoreState = {
  clients: NamedQueryClient[];
  queries: QueryRow[];
  mutations: MutationRow[];
};

const initial: QueryStoreState = { clients: [], queries: [], mutations: [] };

/** Names a single `{ client }` in the config, and shows in the CLI's `client` column. */
export const DEFAULT_CLIENT_NAME = 'default';

/**
 * An id that can't repeat across clients: `<client>/<id>`. With one client it stays the plain id,
 * so what an app with a single `client` prints and accepts doesn't change.
 */
export function qualifyId(clientName: string, id: string): string {
  return queryStore.getClients().length > 1 ? `${clientName}/${id}` : id;
}

export const queryStore = createAxonStore(initial, (set, get) => ({
  setClients: (clients: NamedQueryClient[]) => set({ clients, queries: [], mutations: [] }),
  hasClient: () => get().clients.length > 0,
  getClients: () => get().clients,
  getQueries: () => get().queries,
  getMutations: () => get().mutations,
  /**
   * Snapshots every client's caches now and on every change, until the returned function is
   * called. Only the open tab watches: TanStack Query fires a cache event for every fetch, and a
   * closed panel has no reason to pay for each one.
   */
  watch: (): (() => void) => {
    const { clients } = get();
    const refresh = () =>
      set({
        queries: clients.flatMap((named) =>
          named.client
            .getQueryCache()
            .getAll()
            .map((query) => toQueryRow(named, query))
        ),
        mutations: clients.flatMap((named) =>
          named.client
            .getMutationCache()
            .getAll()
            .map((mutation) => toMutationRow(named, mutation))
        ),
      });
    refresh();
    const stops = clients.flatMap(({ client }) => [
      client.getQueryCache().subscribe(refresh),
      client.getMutationCache().subscribe(refresh),
    ]);
    return () => stops.forEach((stop) => stop());
  },
}));

export const useQueryStore = queryStore.useStore;
