import { runQuery, type AgentQuery } from '../../../../../agent/utils/run-query.util';
import { zustandStore } from '../../stores/zustand.store';
import { ZUSTAND_AGENT } from '../zustand-agent.const';

const ask = (rest: Partial<AgentQuery> = {}) =>
  runQuery([ZUSTAND_AGENT], { topic: 'zustand', ...rest }).text;

// Once, since the store numbers its ids for the life of the module. The off test goes last.
beforeAll(() => {
  zustandStore.reset();
  let notify: (state: unknown, prev: unknown) => void = () => {};
  const subscribe = (listener: typeof notify) => {
    notify = listener;
    return () => {};
  };
  zustandStore.register({ getState: () => ({}), setState: () => {}, subscribe }, { name: 'cart' });
  zustandStore.activate();
  notify({ items: ['milk'] }, { items: [] });
  notify({ items: ['milk'], user: { id: 7 } }, { items: ['milk'] });
});

describe('the zustand topic', () => {
  it('lists changes newest first with the paths they changed', () => {
    expect(ask()).toBe(
      [
        '# zustand · 2 of 2 match',
        'id\tstore\tchanged',
        'zustand-2\tcart\tuser',
        'zustand-1\tcart\titems[0]',
        '# next: --after zustand-2',
      ].join('\n')
    );
  });

  it('gets the diff, not both whole states', () => {
    const row = JSON.parse(ask({ get: 'zustand-2', json: true }));
    expect(row).toMatchObject({
      store: 'cart',
      changes: [{ path: 'user', kind: 'added', after: { id: 7 } }],
    });
    expect(row).not.toHaveProperty('state');
  });

  it('says so when no store is shown', () => {
    zustandStore.reset();
    expect(ask()).toBe('# zustand is off: no store uses withDevtools() or attachStore()');
  });
});
