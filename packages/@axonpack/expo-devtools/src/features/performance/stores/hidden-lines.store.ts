import { createAxonStore } from '../../../core/stores/axon.store';

/**
 * Chart lines hidden by tapping their legend label. A store, so the in-app panel and the React Native
 * DevTools tab hide the same lines and a hidden line stays hidden when the section changes. The FPS
 * and CPU charts use different labels, so one list serves both.
 */
export const hiddenLinesStore = createAxonStore({ hidden: [] as string[] }, (set, get) => ({
  getHidden: (): string[] => get().hidden,
  /** `plotted` is every line the chart draws right now. The last one still showing stays. */
  toggle: (label: string, plotted: string[]) => {
    const { hidden } = get();
    if (hidden.includes(label)) {
      set({ hidden: hidden.filter((other) => other !== label) });
      return;
    }
    const showing = plotted.filter((other) => !hidden.includes(other));
    if (!showing.includes(label) || showing.length < 2) return;
    set({ hidden: [...hidden, label] });
  },
}));

export const useHiddenLinesStore = hiddenLinesStore.useStore;
