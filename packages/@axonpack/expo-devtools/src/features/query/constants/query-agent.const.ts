import type { AgentTopic } from '../../../agent/constants/agent-topics.const';
import { qualifyId, queryStore } from '../stores/query.store';
import { queryStatusLabel, toJsonValue } from '../utils/format-query.util';

type QueryAgentRow = {
  id: string;
  client: string;
  t?: number;
  type: 'query' | 'mutation';
  /** A mutation's key. A query's key is its id. */
  key?: readonly unknown[];
  status: string;
  observers?: number;
  variables?: unknown;
  data: unknown;
  error: unknown;
};

/** Both caches, the one touched last first. A refetch moves a query up, so `--after` sees it. */
function rows(): QueryAgentRow[] {
  // The store keeps its rows in step only while the Query tab watches, so take a fresh snapshot.
  queryStore.watch()();
  const queries = queryStore.getQueries().map((row): QueryAgentRow => ({
    id: qualifyId(row.clientName, row.hash),
    client: row.clientName,
    t: row.updatedAt || undefined,
    type: 'query',
    status: queryStatusLabel(row),
    observers: row.observers,
    data: row.data,
    // An Error is `{}` to JSON.stringify.
    error: row.error == null ? undefined : toJsonValue(row.error),
  }));
  const mutations = queryStore.getMutations().map((row): QueryAgentRow => ({
    id: qualifyId(row.clientName, `mutation-${row.id}`),
    client: row.clientName,
    t: row.submittedAt || undefined,
    type: 'mutation',
    key: row.key,
    status: row.status,
    variables: row.variables,
    data: row.data,
    error: row.error == null ? undefined : toJsonValue(row.error),
  }));
  return [...queries, ...mutations].sort((a, b) => (b.t ?? 0) - (a.t ?? 0));
}

/**
 * With several clients an id is `<client>/<id>`; the bare id still finds its row when only one
 * client holds it. Lists and cursors use the full id, which is exact.
 */
function find(id: string): QueryAgentRow {
  const all = rows();
  const exact = all.find((row) => row.id === id);
  if (exact) return exact;
  const bare = all.filter((row) => row.id.endsWith(`/${id}`));
  if (bare.length === 1) return bare[0];
  if (bare.length > 1) {
    throw new Error(
      `"${id}" is in ${bare.length} clients, use ${bare.map((r) => r.id).join(' or ')}`
    );
  }
  throw new Error(`no query row "${id}", it may have aged out of the buffer`);
}

export const QUERY_AGENT: AgentTopic<QueryAgentRow> = {
  name: 'query',
  about:
    'TanStack Query cache: queries (id is the query hash, or `<client>/<hash>` with several clients) and mutations, last updated first',
  rows,
  find,
  enabled: queryStore.hasClient,
  off: 'no QueryClient in config.query.client or config.query.clients',
  fields: {
    id: (r) => r.id,
    client: (r) => r.client,
    t: (r) => r.t,
    type: (r) => r.type,
    key: (r) => r.key,
    status: (r) => r.status,
    observers: (r) => r.observers,
    variables: (r) => r.variables,
    data: (r) => r.data,
    error: (r) => r.error,
  },
  show: ['id', 'type', 'status', 'observers', 'error'],
};
