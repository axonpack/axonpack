import { create } from 'zustand';

type Counter = { count: number; increment: () => void };

/** Zustand state. The devtools Zustand tab shows every change to it. */
export const useCounter = create<Counter>((set) => ({
  count: 0,
  increment: () => set(({ count }) => ({ count: count + 1 })),
}));
