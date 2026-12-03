import { zustandStore } from '../../stores/zustand.store';
import type { ZustandStoreLike } from '../../types/zustand.type';
import { attachStore, withDevtools } from '../with-devtools.service';

type SetState<T> = (partial: Partial<T> | ((state: T) => Partial<T>), replace?: boolean) => void;

// The smallest store with zustand's vanilla `createStore` contract: the initializer gets `set`, `get`
// and the store API, and the state is assigned after it returns. So the test needs no zustand.
function createStore<T extends object>(
  initializer: (set: SetState<T>, get: () => T, api: ZustandStoreLike) => T
) {
  let state: T;
  const listeners = new Set<(state: unknown, prev: unknown) => void>();
  const setState: SetState<T> = (partial, replace) => {
    const next = typeof partial === 'function' ? partial(state) : partial;
    const prev = state;
    state = replace ? (next as T) : { ...state, ...next };
    listeners.forEach((listener) => listener(state, prev));
  };
  const api = {
    getState: () => state,
    setState: setState as ZustandStoreLike['setState'],
    subscribe: (listener: (state: unknown, prev: unknown) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    listenerCount: () => listeners.size,
  };
  state = initializer(setState, () => state, api);
  return api;
}

type Counter = { count: number; inc: () => void };
const counter = (set: SetState<Counter>): Counter => ({
  count: 0,
  inc: () => set((state) => ({ count: state.count + 1 })),
});

beforeEach(() => {
  zustandStore.reset();
});

describe('withDevtools', () => {
  it('leaves the store working as it did', () => {
    const plain = createStore(counter);
    const wrapped = createStore(withDevtools(counter, { name: 'counter' }));
    zustandStore.activate();
    plain.getState().inc();
    wrapped.getState().inc();

    expect(Object.keys(wrapped.getState())).toEqual(Object.keys(plain.getState()));
    expect(wrapped.getState().count).toBe(plain.getState().count);
    expect(zustandStore.getSnapshot()).toHaveLength(1);
  });

  it('subscribes and records nothing until the support is active', () => {
    const store = createStore(withDevtools(counter, { name: 'counter' }));
    store.getState().inc();

    expect(store.listenerCount()).toBe(0);
    expect(zustandStore.getSnapshot()).toEqual([]);
    expect(zustandStore.getStoreNames()).toEqual(['counter']);
  });
});

describe('attachStore', () => {
  it('shows a store it did not create, until the returned function runs', () => {
    const store = createStore(counter);
    zustandStore.activate();
    const detach = attachStore(store, { name: 'library' });
    store.getState().inc();
    detach();
    store.getState().inc();

    expect(zustandStore.getSnapshot()).toHaveLength(1);
    expect(zustandStore.getStoreNames()).toEqual([]);
    expect(store.listenerCount()).toBe(0);
  });
});
