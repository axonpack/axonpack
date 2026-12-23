import { createAxonStore } from './axon.store';

/**
 * The panel's open tab: a built-in tab's key, or a support's id. A store so a tab can open another,
 * as the Files tab opens a database in SQLite, and so the choice outlives the panel closing.
 */
export const devtoolsTabStore = createAxonStore({ tab: 'network' }, (set) => ({
  select: (tab: string) => set({ tab }),
}));

export const useDevtoolsTabStore = devtoolsTabStore.useStore;
