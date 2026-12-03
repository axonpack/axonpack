import type { ImageSourcePropType } from 'react-native';

import { createAxonStore } from './axon.store';

/** The config's `logo`, set once by the start. `null` shows the axonpack logo. */
export const appLogoStore = createAxonStore(
  { logo: null as ImageSourcePropType | null },
  (set, get) => ({
    setLogo: (logo: ImageSourcePropType | null) => set({ logo }),
    getLogo: () => get().logo,
  })
);

export const useAppLogoStore = appLogoStore.useStore;
