import { createAxonStore } from './axon.store';
import type { DevtoolsSupport } from '../types/devtools-support.type';

/** The config's `supports`, set once by the start and never changed after. */
export const supportsStore = createAxonStore({ supports: [] as DevtoolsSupport[] }, (set, get) => ({
  setSupports: (supports: DevtoolsSupport[]) => set({ supports }),
  getSupports: () => get().supports,
}));

export const useSupportsStore = supportsStore.useStore;
