import { maskNetworkEntryForAgent } from '../../../features/network/services/redact-network.service';
import type { NetworkLogEntry } from '../../../features/network/stores/network-log.store';
import { previewAgent } from '../../../support/preview/v0/constants/preview-agent.const';
import { REDUX_AGENT } from '../../../support/redux/v5/constants/redux-agent.const';
import { ZUSTAND_AGENT } from '../../../support/zustand/v5/constants/zustand-agent.const';
import { TOPICS, type AgentTopic } from '../../constants/agent-topics.const';
import { runQuery, type AgentQuery } from '../run-query.util';

const NOW = Date.now();
const BODY = `{"items":[{"id":7,"name":"a"}],"note":"the token is here ${'y'.repeat(5000)}"}`;

// One row every topic's getters can read, so the flags meet each topic's real fields and detail.
const ROW = {
  kind: 'http',
  id: 'x1',
  t: NOW,
  startedAt: NOW,
  timestamp: NOW,
  method: 'GET',
  url: 'https://api.test/feed',
  status: 'success',
  statusCode: 200,
  level: 'log',
  message: 'hello',
  args: [],
  store: 'cart',
  changes: [],
  action: { type: 'add' },
  name: 'one',
  value: { body: BODY },
  data: { body: BODY },
  requestHeaders: { accept: 'json' },
  responseBody: BODY,
};

const SUPPORT: AgentTopic[] = [
  REDUX_AGENT,
  ZUSTAND_AGENT,
  previewAgent({ enabled: true }, {} as never),
];

// Built-in and support topics alike, with the store swapped for ROW and every gate open.
const ALL = [...TOPICS, ...SUPPORT].map((topic): AgentTopic => ({
  ...topic,
  rows: () => [ROW],
  enabled: undefined,
  prepare: undefined,
  find: undefined,
}));

describe.each(ALL.map((topic) => [topic.name, topic] as const))(
  'every flag on %s',
  (name, topic) => {
    const ask = (rest: Partial<AgentQuery>) => runQuery([topic], { topic: name, ...rest }).text;
    const id = topic.fields.id(ROW);

    it('lists with --max-chars, --fields row-bytes and paths, --sort -row-bytes and --where row-bytes', () => {
      for (const rest of [
        { maxChars: 10 },
        { fields: 'id,row-bytes', sort: '-row-bytes' },
        { where: ['row-bytes>1'], fields: 'id' },
        { fields: 'id,requestHeaders.accept' },
      ]) {
        expect(ask(rest)).not.toMatch(/^error:/);
      }
    });

    it('greps with --context', () => {
      const text = ask({ grep: 'token', context: 5 });
      expect(text).not.toMatch(/^error:/);
      expect(text).toContain('match');
    });

    it('answers --exists with a count', () => {
      expect(ask({ exists: true })).toBe('1');
      expect(ask({ exists: true, grep: 'nowhere-at-all' })).toBe('0');
    });

    it('truncates with --max-bytes', () => {
      expect(ask({ maxBytes: 20 })).toContain('# truncated:');
      expect(ask({ get: id, maxBytes: 20 })).toContain('# truncated:');
    });

    it('gets with --pick, --shape and --max-chars', () => {
      expect(ask({ get: id, pick: 'id' })).not.toMatch(/^error:|yyyy/);
      const shape = ask({ get: id, shape: true });
      expect(shape).not.toMatch(/^error:|yyyy/);
      expect(shape.length).toBeLessThan(1024);
      expect(ask({ get: id, maxChars: 10 })).not.toMatch(/^error:|yyyyyyyyyyy/);
    });
  }
);

describe('reading part of a row', () => {
  const entry: NetworkLogEntry = {
    kind: 'http',
    id: 'n1',
    method: 'GET',
    url: 'https://api.test/me',
    status: 'success',
    statusCode: 200,
    startedAt: NOW,
    requestHeaders: { Authorization: 'Bearer SECRET-1', Accept: 'json' },
    responseHeaders: { 'content-type': 'application/json' },
    responseBody: `token=SECRET-0 ${'z'.repeat(30000)}`,
  };
  const small: NetworkLogEntry = { ...entry, id: 'n2', responseBody: 'ok' };
  const network: AgentTopic<NetworkLogEntry> = {
    name: 'network',
    about: 'requests',
    rows: () => [small, entry].map((each) => maskNetworkEntryForAgent(each) as NetworkLogEntry),
    fields: { id: (e) => e.id, t: (e) => e.startedAt, code: (e) => e.statusCode },
    show: ['id', 'code'],
  };
  const ask = (rest: Partial<AgentQuery>) =>
    runQuery([network], { topic: 'network', ...rest }).text;

  it('picks only the paths asked for, and a field by name', () => {
    const text = ask({ get: 'n1', pick: 'statusCode,responseHeaders.content-type,code' });
    expect(JSON.parse(text.split('\n').slice(1).join('\n'))).toEqual({
      statusCode: 200,
      'responseHeaders.content-type': 'application/json',
      code: 200,
    });
  });

  it('lists the paths on a wrong one', () => {
    expect(ask({ get: 'n1', pick: 'nope' })).toMatch(/^error: no path "nope".*Paths: .*statusCode/);
    expect(ask({ get: 'n1', pick: 'code.status' })).toMatch(/^error: no path "code.status"/);
  });

  it('keeps redaction in picked and matched values', () => {
    expect(ask({ get: 'n1', pick: 'requestHeaders.Authorization' })).toContain('[redacted]');
    expect(ask({ grep: 'bearer' })).toContain('0 of 2 match');
    expect(ask({ grep: 'accept|json', context: 3 })).not.toContain('SECRET-1');
  });

  it('shapes a large body into types and sizes', () => {
    const text = ask({ get: 'n1', shape: true });
    expect(text).toContain('responseBody: string, 29 KB');
    expect(text).not.toContain('zzz');
  });

  it('shows the field and the text around a match', () => {
    expect(ask({ grep: 'token', context: 4 })).toContain('n1\tresponseBody: token=SEC...');
  });

  it('cuts strings at --max-chars with the length left', () => {
    expect(ask({ get: 'n1', maxChars: 5, pick: 'responseBody' })).toContain(
      '"token...[+30010 chars]"'
    );
  });

  it('sorts by row-bytes and reads nested fields', () => {
    expect(ask({ sort: '-row-bytes', fields: 'id,row-bytes,requestHeaders.Accept' })).toMatch(
      /n1\t\d{5}\tjson\nn2\t\d{3}\tjson/
    );
  });

  it('ends a long list with where to go on', () => {
    expect(ask({ maxBytes: 45 })).toMatch(/# truncated: 1 of 2 rows, use --before n2$/);
  });
});
