import { UI_NOTIFY_INTERVAL_MS } from '../../../../../core/utils/coalesce-notify.util';
import { zustandStore } from '../zustand.store';

type Listener = (state: unknown, prev: unknown) => void;

// A store whose changes the test pushes by hand.
function fakeStore(initial: unknown) {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    getState: () => state,
    setState: (next: unknown) => {
      const prev = state;
      state = next;
      listeners.forEach((listener) => listener(state, prev));
    },
    subscribe: jest.fn((listener: Listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }),
    listenerCount: () => listeners.size,
  };
}

// Fake from the start: the store's notify waits on a timer, and a real one left pending by an
// earlier test would swallow the first notify of a later one.
jest.useFakeTimers();

beforeEach(() => {
  zustandStore.reset();
  jest.runOnlyPendingTimers();
});

describe('zustandStore', () => {
  it('replaces a store registered under the same name', () => {
    const first = fakeStore({ n: 1 });
    const second = fakeStore({ n: 2 });
    zustandStore.activate();
    zustandStore.register(first, { name: 'cart' });
    zustandStore.register(second, { name: 'cart' });
    first.setState({ n: 10 });

    expect(zustandStore.getStoreNames()).toEqual(['cart']);
    expect(zustandStore.getState('cart')).toEqual({ n: 2 });
    expect(first.listenerCount()).toBe(0);
    expect(zustandStore.getSnapshot()).toEqual([]);
  });

  it('keeps a registration from before the start and subscribes when it activates', () => {
    const store = fakeStore({ n: 1 });
    zustandStore.register(store, { name: 'cart' });
    expect(store.subscribe).not.toHaveBeenCalled();

    zustandStore.activate();
    store.setState({ n: 2 });
    expect(zustandStore.getSnapshot()[0]).toMatchObject({
      store: 'cart',
      prevState: { n: 1 },
      state: { n: 2 },
    });
  });

  it('only lets the newest registration of a name take itself off', () => {
    const first = fakeStore({});
    const unregisterFirst = zustandStore.register(first, { name: 'cart' });
    zustandStore.register(fakeStore({}), { name: 'cart' });
    unregisterFirst();

    expect(zustandStore.getStoreNames()).toEqual(['cart']);
  });

  it('redacts before storing, and drops a change when redact throws', () => {
    const store = fakeStore({ token: 'a' });
    zustandStore.activate();
    zustandStore.register(store, {
      name: 'session',
      redact: (state) => {
        if ((state as { token: string }).token === 'boom') throw new Error('no');
        return { ...(state as object), token: '[redacted]' };
      },
    });
    store.setState({ token: 'b' });
    store.setState({ token: 'boom' });

    expect(zustandStore.getSnapshot()).toHaveLength(1);
    expect(zustandStore.getSnapshot()[0].state).toEqual({ token: '[redacted]' });
    expect(zustandStore.getState('session')).toBeUndefined();
  });

  it('keeps the state live but records nothing while paused, and sets a nested value', () => {
    const store = fakeStore({ todos: [{ done: false }] });
    zustandStore.activate();
    zustandStore.register(store, { name: 'todos' });
    zustandStore.setPaused(true);

    expect(zustandStore.setValue('todos', ['todos', '0', 'done'], true)).toBeNull();
    expect(store.getState()).toEqual({ todos: [{ done: true }] });
    expect(zustandStore.getSnapshot()).toEqual([]);
    expect(zustandStore.setValue('nope', ['a'], 1)).toBe('No store is registered as "nope".');
    expect(zustandStore.setValue('todos', [], 1)).toBe('Name the key to set.');
  });

  it('tells subscribers at most once per window, with the newest state', () => {
    const store = fakeStore({ n: 0 });
    zustandStore.register(store, { name: 'heavy' });
    zustandStore.activate();
    const seen: unknown[] = [];
    const off = zustandStore.subscribe(() => seen.push(zustandStore.getState('heavy')));

    for (let n = 1; n <= 50; n++) store.setState({ n });
    expect(seen).toEqual([]);
    expect(zustandStore.getSnapshot()).toHaveLength(50);
    jest.advanceTimersByTime(UI_NOTIFY_INTERVAL_MS);
    expect(seen).toEqual([{ n: 50 }]);

    store.setState({ n: 51 });
    jest.advanceTimersByTime(UI_NOTIFY_INTERVAL_MS);
    expect(seen).toEqual([{ n: 50 }, { n: 51 }]);

    zustandStore.setPaused(true);
    store.setState({ n: 52 });
    jest.advanceTimersByTime(UI_NOTIFY_INTERVAL_MS);
    expect(seen).toHaveLength(3); // the pause itself, then nothing

    zustandStore.clear();
    expect(seen).toHaveLength(4);
    off();
  });
});
