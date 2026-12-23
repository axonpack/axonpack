import { notifyManager, QueryClient } from '@tanstack/query-core';

import { runQuery, type AgentQuery } from '../../../../../agent/utils/run-query.util';
import { queryStore } from '../../stores/query.store';
import type { QueryClientLike } from '../../types/query.type';
import { QUERY_AGENT } from '../query-agent.const';

// TanStack batches cache events onto a timer; running them inline keeps every assertion synchronous.
notifyManager.setScheduler((callback) => callback());

const ask = (rest: Partial<AgentQuery> = {}) =>
  runQuery([QUERY_AGENT], { topic: 'query', ...rest }).text;

let client: QueryClient;
let clock = 1_000_000;

beforeEach(async () => {
  jest.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
  client = new QueryClient();
  queryStore.setClients([{ name: 'default', client: client as unknown as QueryClientLike }]);
  await client.fetchQuery({ queryKey: ['todos'], queryFn: async () => ['milk'] });
  await client
    .fetchQuery({
      queryKey: ['user'],
      queryFn: async () => {
        throw new Error('401 Unauthorized');
      },
      retry: false,
    })
    .catch(() => {});
});

afterEach(() => {
  client.clear();
  jest.restoreAllMocks();
});

describe('the query topic', () => {
  it('lists the cache, last updated first, in the default columns', () => {
    expect(ask()).toBe(
      [
        '# query · 2 of 2 match',
        'id\ttype\tstatus\tobservers\terror',
        '["user"]\tquery\terror\t0\tError: 401 Unauthorized',
        '["todos"]\tquery\tinactive\t0\t-',
        '# next: --after ["user"]',
      ].join('\n')
    );
  });

  it('filters on status', () => {
    expect(ask({ where: ['status=error'], fields: 'id', json: true })).toBe(
      '{"id":"[\\"user\\"]"}'
    );
  });

  it('gets a query with its data', () => {
    expect(JSON.parse(ask({ get: '["todos"]', json: true }))).toMatchObject({
      type: 'query',
      data: ['milk'],
    });
  });

  it('says so when no client was passed', () => {
    queryStore.setClients([]);
    expect(ask()).toBe('# query is off: no QueryClient given to the Query support');
  });

  it('filters on the client column with one client, ids staying plain', () => {
    expect(ask({ where: ['client=default'], fields: 'id', json: true })).toContain('user');
  });
});

describe('several clients', () => {
  let other: QueryClient;

  beforeEach(async () => {
    other = new QueryClient();
    queryStore.setClients([
      { name: 'app', client: client as unknown as QueryClientLike },
      { name: 'nurse', client: other as unknown as QueryClientLike },
    ]);
    await other.fetchQuery({ queryKey: ['todos'], queryFn: async () => ['bread'] });
    await other.fetchQuery({ queryKey: ['only-nurse'], queryFn: async () => 1 });
  });

  afterEach(() => other.clear());

  it('prefixes ids with the client and filters on it', () => {
    const ids = ask({ where: ['client=nurse'], fields: 'id', json: true })
      .split('\n')
      .map((line) => JSON.parse(line).id);
    expect(ids).toEqual(['nurse/["only-nurse"]', 'nurse/["todos"]']);
  });

  it('gets by the full id, from the right client', () => {
    expect(JSON.parse(ask({ get: 'nurse/["todos"]', json: true })).data).toEqual(['bread']);
    expect(JSON.parse(ask({ get: 'app/["todos"]', json: true })).data).toEqual(['milk']);
  });

  it('accepts a bare id when one client holds it, and names the choices when two do', () => {
    expect(JSON.parse(ask({ get: '["only-nurse"]', json: true })).client).toBe('nurse');
    expect(ask({ get: '["todos"]' })).toContain('is in 2 clients');
  });
});
