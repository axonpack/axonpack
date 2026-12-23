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

/** What `useSupport()` returns: the clients, and their queries and mutations while the tab watches. */
export type TanstackQuerySupportData = {
  clients: NamedQueryClient[];
  queries: QueryRow[];
  mutations: MutationRow[];
};

/**
 * The Query tab's setup. TanStack Query is not a dependency of this package, so the tab sees only
 * the clients handed to it here.
 */
export type TanstackQuerySupportConfig = {
  /**
   * Your app's TanStack Query v5 `QueryClient`, the same instance passed to `QueryClientProvider`.
   * The tab lists its queries and mutations as they change, and can refetch, invalidate, reset or
   * remove a query, or hold it in a loading or error state to see how a screen handles it.
   */
  client?: QueryClientLike;
  /**
   * Several clients, each under a name, for an app that keeps more than one (a feature module with
   * its own defaults, say). The Query tab gets a client dropdown, `devtools query` gets a `client`
   * column, and ids become `<name>/<queryHash>`. Names must be unique. When both this and `client`
   * are set, `clients` wins.
   */
  clients?: NamedQueryClient[];
};
