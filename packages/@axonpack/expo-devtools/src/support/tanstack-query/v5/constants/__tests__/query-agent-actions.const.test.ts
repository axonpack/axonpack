import { notifyManager, QueryClient } from '@tanstack/query-core';

import { runAction } from '../../../../../agent/utils/run-action.util';
import { queryStore } from '../../stores/query.store';
import type { QueryClientLike } from '../../types/query.type';
import { QUERY_AGENT } from '../query-agent.const';

notifyManager.setScheduler((callback) => callback());

const act = (action: string, args: string[] = [], where?: string[]) =>
  runAction([QUERY_AGENT], { topic: 'query', action, args, options: where ? { where } : {} });

let app: QueryClient;
let auth: QueryClient;
const calls = { todos: 0, session: 0 };

beforeEach(async () => {
  app = new QueryClient();
  auth = new QueryClient();
  queryStore.setClients([
    { name: 'app', client: app as unknown as QueryClientLike },
    { name: 'auth', client: auth as unknown as QueryClientLike },
  ]);
  calls.todos = 0;
  calls.session = 0;
  await app.fetchQuery({ queryKey: ['todos'], queryFn: async () => ++calls.todos });
  await auth.fetchQuery({ queryKey: ['todos'], queryFn: async () => 'a' });
  await auth.fetchQuery({ queryKey: ['session'], queryFn: async () => ++calls.session });
  await app
    .getMutationCache()
    .build(app, { mutationFn: async () => 1 })
    .execute(undefined);
});

afterEach(() => {
  app.clear();
  auth.clear();
});

describe('query actions', () => {
  it('refetches one query by its full id, in its own client', () => {
    expect(act('refetch', ['app/["todos"]'])).toBe('# query · refetching 1 query\napp/["todos"]');
    expect(calls.todos).toBe(2);
  });

  it('takes a bare id when one client holds it, and names the choices when two do', () => {
    expect(act('invalidate', ['["session"]'])).toBe(
      '# query · invalidated 1 query\nauth/["session"]'
    );
    expect(auth.getQueryCache().find({ queryKey: ['session'] })!.state.isInvalidated).toBe(true);
    expect(act('remove', ['["todos"]'])).toBe(
      'error: "["todos"]" is in 2 clients, use app/["todos"] or auth/["todos"]'
    );
    expect(app.getQueryCache().getAll()).toHaveLength(1);
  });

  it('acts on every match of --where and nothing else', () => {
    expect(act('remove', [], ['client=auth'])).toBe(
      '# query · removed 2 queries\nauth/["session"]\nauth/["todos"]'
    );
    expect(auth.getQueryCache().getAll()).toHaveLength(0);
    expect(app.getQueryCache().getAll()).toHaveLength(1);
  });

  it('says 0 when nothing matches', () => {
    expect(act('reset', [], ['client=nobody'])).toBe('# query · reset 0 queries');
  });

  it('refuses a mutation, a bad clause, and both or neither of id and --where', () => {
    const mutation = app.getMutationCache().getAll()[0];
    expect(act('remove', [`app/mutation-${mutation.mutationId}`])).toContain('is a mutation');
    expect(act('remove', [], ['nope'])).toContain('error: bad --where');
    expect(act('remove')).toBe('error: give an id or --where, not both and not neither');
    expect(act('remove', ['x'], ['client=app'])).toBe(
      'error: give an id or --where, not both and not neither'
    );
    expect(act('remove', ['app/["gone"]'])).toContain('no query row');
  });

  it('works with a single client and plain ids', () => {
    queryStore.setClients([{ name: 'default', client: app as unknown as QueryClientLike }]);
    expect(act('invalidate', ['["todos"]'])).toBe('# query · invalidated 1 query\n["todos"]');
  });
});
