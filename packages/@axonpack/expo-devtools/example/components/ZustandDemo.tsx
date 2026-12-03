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

export function ZustandDemo() {
  const counter = useCounterStore();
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
