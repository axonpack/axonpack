import { createAxonStore } from '../../../../core/stores/axon.store';
import type {
  ForcedQueryState,
  MutationLike,
  MutationRow,
  NamedQueryClient,
  QueryLike,
  QueryRow,
  QueryStateLike,
  TanstackQuerySupportData,
} from '../types/query.type';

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

const initial: TanstackQuerySupportData = { clients: [], queries: [], mutations: [] };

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

/**
 * The hook the entry exports. Queries and mutations fill in while the Query tab is open, since only
 * the open tab watches the caches.
 */
export const useSupport = (): TanstackQuerySupportData => queryStore.useStore();
