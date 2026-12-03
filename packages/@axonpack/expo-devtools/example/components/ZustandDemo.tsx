import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { attachStore, withDevtools } from '@axonpack/expo-devtools/support/zustand/v5';
import { create, useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { ActionButton } from './ActionButton';

type Todo = { id: number; title: string; done: boolean };

type CounterState = {
  count: number;
  todos: Todo[];
  increment: () => void;
  addTodo: () => void;
  toggleFirst: () => void;
};

/** A hook store from `create()`, shown in the tab through `withDevtools`. */
export const useCounterStore = create<CounterState>()(
  withDevtools(
    (set) => ({
      count: 0,
      todos: [],
      increment: () => set((state) => ({ count: state.count + 1 })),
      addTodo: () =>
        set((state) => ({
          todos: [
            ...state.todos,
            { id: state.todos.length + 1, title: `Todo ${state.todos.length + 1}`, done: false },
          ],
        })),
      toggleFirst: () =>
        set((state) => ({
          todos: state.todos.map((todo, i) => (i === 0 ? { ...todo, done: !todo.done } : todo)),
        })),
    }),
    { name: 'counter' }
  )
);

/**
 * A vanilla store, standing in for one a library creates and you can't wrap. `attachStore` shows it
 * in the tab.
 */
export const settingsStore = createStore<{ theme: 'light' | 'dark' }>()(() => ({
  theme: 'light',
}));
attachStore(settingsStore, { name: 'settings' });

export const useCartStore = create<{
  items: { sku: string; qty: number }[];
  add: (sku: string) => void;
  clear: () => void;
}>()(
  withDevtools(
    (set) => ({
      items: [],
      add: (sku) =>
        set((state) => {
          const found = state.items.find((i) => i.sku === sku);
          return {
            items: found
              ? state.items.map((i) => (i.sku === sku ? { ...i, qty: i.qty + 1 } : i))
              : [...state.items, { sku, qty: 1 }],
          };
        }),
      clear: () => set({ items: [] }),
    }),
    { name: 'cart' }
  )
);

export const useSessionStore = create<{
  user: { id: number; name: string } | null;
  signIn: () => void;
  signOut: () => void;
}>()(
  withDevtools(
    (set) => ({
      user: null,
      signIn: () => set({ user: { id: 7, name: 'Ada' } }),
      signOut: () => set({ user: null }),
    }),
    { name: 'session' }
  )
);

export const useFiltersStore = create<{
  query: string;
  sort: 'new' | 'price';
  tags: string[];
  setSort: () => void;
  addTag: () => void;
  reset: () => void;
}>()(
  withDevtools(
    (set) => ({
      query: '',
      sort: 'new',
      tags: [],
      setSort: () => set((state) => ({ sort: state.sort === 'new' ? 'price' : 'new' })),
      addTag: () => set((state) => ({ tags: [...state.tags, `tag-${state.tags.length + 1}`] })),
      reset: () => set({ query: '', sort: 'new', tags: [] }),
    }),
    { name: 'filters' }
  )
);

// A large store that changes fast, to see the panels keep up: 5,000 items, 20 updates a second.
let heavyTimer: ReturnType<typeof setInterval> | null = null;

export const useHeavyStore = create<{
  items: { id: number; value: number }[];
  ticks: number;
  running: boolean;
  toggle: () => void;
}>()(
  withDevtools(
    (set, get) => ({
      items: Array.from({ length: 5000 }, (_, id) => ({ id, value: 0 })),
      ticks: 0,
      running: false,
      toggle: () => {
        if (heavyTimer) {
          clearInterval(heavyTimer);
          heavyTimer = null;
          set({ running: false });
          return;
        }
        heavyTimer = setInterval(() => {
          const { items, ticks } = get();
          const index = ticks % items.length;
          const next = items.slice();
          next[index] = { id: index, value: items[index].value + 1 };
          set({ items: next, ticks: ticks + 1 });
        }, 50);
        set({ running: true });
      },
    }),
    { name: 'heavy' }
  )
);

export function ZustandDemo() {
  const cart = useCartStore();
  const session = useSessionStore();
  const filters = useFiltersStore();
  const counter = useCounterStore();
  const heavy = useHeavyStore();
  const settings = useStore(settingsStore);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Zustand</Text>
      <Text style={styles.intro}>
        Two Zustand stores, one wrapped in withDevtools and one attached. Tap below, then open the
        Zustand tab: open a change for its diff, or set a value from the toolbar, e.g. key count,
        value 10.
      </Text>
      <Text style={styles.state}>
        {JSON.stringify({ count: counter.count, todos: counter.todos, ...settings })}
      </Text>
      <View style={styles.grid}>
        <ActionButton label="Increment" onPress={counter.increment} />
        <ActionButton label="Add todo" onPress={counter.addTodo} />
        <ActionButton label="Toggle #1" onPress={counter.toggleFirst} />
        <ActionButton
          label="Toggle theme"
          onPress={() =>
            settingsStore.setState({ theme: settings.theme === 'light' ? 'dark' : 'light' })
          }
        />
      </View>

      <Text style={styles.header}>More stores</Text>
      <Text style={styles.state}>
        {JSON.stringify({
          cart: cart.items,
          session: session.user,
          filters: { sort: filters.sort, tags: filters.tags },
        })}
      </Text>
      <View style={styles.grid}>
        <ActionButton label="Cart: add shirt" onPress={() => cart.add('shirt')} />
        <ActionButton label="Cart: clear" onPress={cart.clear} />
        <ActionButton label="Sign in" onPress={session.signIn} />
        <ActionButton label="Sign out" onPress={session.signOut} />
        <ActionButton label="Filters: sort" onPress={filters.setSort} />
        <ActionButton label="Filters: add tag" onPress={filters.addTag} />
        <ActionButton label="Filters: reset" onPress={filters.reset} />
      </View>

      <Text style={styles.header}>Heavy store</Text>
      <Text style={styles.state}>
        {JSON.stringify({ items: heavy.items.length, ticks: heavy.ticks })}
      </Text>
      <View style={styles.grid}>
        <ActionButton label={heavy.running ? 'Stop' : 'Start'} onPress={heavy.toggle} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  header: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  intro: {
    marginTop: 8,
    fontSize: 13,
    color: '#555',
    textAlign: 'center',
  },
  state: {
    marginTop: 8,
    marginBottom: 20,
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#0a7ea4',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
