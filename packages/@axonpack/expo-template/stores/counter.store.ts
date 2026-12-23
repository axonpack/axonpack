import { create } from 'zustand';

type CounterState = { count: number; increment: () => void };

/** A first store. The devtools Zustand tab shows it and every change to it. */
export const useCounter = create<CounterState>((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
}));
