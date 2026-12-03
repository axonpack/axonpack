import { createAxonStore } from '../../../../core/stores/axon.store';
import { DEFAULT_SEARCH_MODES, type SearchModes } from '../../../../core/utils/text-search.util';

export type ZustandFilters = {
  search: string;
  modes: SearchModes;
};

export type ZustandViewState = {
  filters: ZustandFilters;
  filtersOpen: boolean;
  /** The two accordions. Kept here so leaving the tab keeps them as they were. */
  stateOpen: boolean;
  changesOpen: boolean;
};

const initial: ZustandViewState = {
  filters: { search: '', modes: DEFAULT_SEARCH_MODES },
  filtersOpen: false,
  stateOpen: false,
  changesOpen: true,
};

export const zustandViewStore = createAxonStore(initial, (set, get) => ({
  patchFilters: (patch: Partial<ZustandFilters>) =>
    set({ filters: { ...get().filters, ...patch } }),
  setFiltersOpen: (filtersOpen: boolean) => set({ filtersOpen }),
  toggleState: () => set({ stateOpen: !get().stateOpen }),
  toggleChanges: () => set({ changesOpen: !get().changesOpen }),
}));

export const useZustandViewStore = zustandViewStore.useStore;
