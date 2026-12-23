import { mmkvAdapter, secureStoreAdapter, type DevtoolsConfig } from '@axonpack/expo-devtools';
import PreviewSupport from '@axonpack/expo-devtools/support/preview/v0';
import ZustandSupport from '@axonpack/expo-devtools/support/zustand/v5';
import * as SecureStore from 'expo-secure-store';

import { queryClient } from './lib/query-client';
import { storage } from './lib/storage';

export const devtoolsConfig = {
  // The one switch. Off, the provider renders its children and nothing else: no button, no panel,
  // nothing patched. `__DEV__` is false in a release build. Use your own flag for a tester build.
  enabled: __DEV__,
  storage: {
    adapters: [
      mmkvAdapter({ driver: storage }),
      // SecureStore can't list its keys, so name the ones worth watching.
      secureStoreAdapter({ driver: SecureStore, keys: ['session'] }),
    ],
  },
  query: { clients: [{ name: 'app', client: queryClient }] },
  supports: [
    // Previews need a bucket: set EXPO_PUBLIC_PREVIEW_S3_URL. Without it the Preview tab says so.
    PreviewSupport.configure({
      enabled: true,
      s3Config: { url: process.env.EXPO_PUBLIC_PREVIEW_S3_URL as string },
      devPreviewServers: true,
    }),
    ZustandSupport.configure(),
  ],
} satisfies DevtoolsConfig;
