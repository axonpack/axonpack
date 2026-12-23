import type { AgentAction, AgentTopic } from '../../../../agent/constants/agent-topics.const';
import { runQuery } from '../../../../agent/utils/run-query.util';
import {
  invalidateQuery,
  refetchQuery,
  removeQuery,
  resetQuery,
} from '../services/query-actions.service';
import { qualifyId, queryStore } from '../stores/query.store';
import type { QueryRow } from '../types/query.type';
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
      `"${id}" is in ${bare.length} clients, use ${bare
        .map((r) => r.id)
        .sort()
        .join(' or ')}`
    );
  }
  throw new Error(`no query row "${id}", it may have aged out of the buffer`);
}

/**
 * The queries a command names: one by id (as `get` finds it), or every one `--where` matches, found
 * by running the list query for their ids so the clauses mean what they do there.
 */
function targets(id: string | undefined, where: string[] | undefined): QueryRow[] {
  if ((id === undefined) === (where === undefined)) {
    throw new Error('give an id or --where, not both and not neither');
  }
  const byId = new Map(
    queryStore.getQueries().map((row) => [qualifyId(row.clientName, row.hash), row])
  );
  if (id !== undefined) {
    const found = find(id);
    if (found.type !== 'query')
      throw new Error(`"${id}" is a mutation, only queries can be acted on`);
    return [byId.get(found.id)!];
  }
  const reply = runQuery([QUERY_AGENT], {
    topic: 'query',
    where: [...where!, 'type=query'],
    fields: 'id',
    json: true,
    full: true,
    limit: Number.MAX_SAFE_INTEGER,
  }).text;
  if (reply.startsWith('error: ')) throw new Error(reply.slice('error: '.length));
  return reply
    .split('\n')
    .filter(Boolean)
    .map((line) => byId.get(JSON.parse(line).id)!);
}

const VERBS = {
  refetch: ['refetching', refetchQuery],
  invalidate: ['invalidated', invalidateQuery],
  reset: ['reset', resetQuery],
  remove: ['removed', removeQuery],
} as const;

const ACTIONS: Record<string, AgentAction> = Object.fromEntries(
  Object.entries(VERBS).map(([verb, [done, act]]) => [
    verb,
    {
      usage: '<id> | --where <clause>...',
      args: [0, 1],
      options: ['where'],
      run: ([id], { where }) => {
        // The store keeps its rows in step only while the Query tab watches, so take a snapshot.
        queryStore.watch()();
        const hit = targets(id, where);
        for (const { client, query } of hit) act(client, query);
        // By id, not the list's last-updated order, which ties and flips between queries fetched
        // in the same millisecond.
        const ids = hit.map((row) => qualifyId(row.clientName, row.hash)).sort();
        return [
          `# query · ${done} ${hit.length} ${hit.length === 1 ? 'query' : 'queries'}`,
          ...ids,
        ].join('\n');
      },
    } satisfies AgentAction,
  ])
);

export const QUERY_AGENT: AgentTopic<QueryAgentRow> = {
  name: 'query',
  about:
    'TanStack Query cache: queries (id is the query hash, or `<client>/<hash>` with several clients) and mutations, last updated first',
  rows,
  find,
  enabled: queryStore.hasClient,
  off: 'no QueryClient given to the Query support',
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
  actions: ACTIONS,
};
