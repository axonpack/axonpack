import { mmkvAdapter, secureStoreAdapter, type DevtoolsConfig } from '@axonpack/expo-devtools';
import PreviewSupport from '@axonpack/expo-devtools/support/preview/v0';
import SQLiteSupport from '@axonpack/expo-devtools/support/sqlite/v3';
import TanstackQuerySupport from '@axonpack/expo-devtools/support/tanstack-query/v5';
import ZustandSupport from '@axonpack/expo-devtools/support/zustand/v5';
import { QueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import { createMMKV } from 'react-native-mmkv';

// What the devtools watch. The app imports these too, so each tab shows the real thing.
export const queryClient = new QueryClient();
export const storage = createMMKV({ id: 'app' });
export const database = SQLite.openDatabaseSync('app.db');

export const devtoolsConfig = {
  // The one switch. Off, the provider renders its children and nothing else.
  // `__DEV__` is false in a release build.
  enabled: __DEV__,
  storage: {
    adapters: [
      mmkvAdapter({ driver: storage }),
      secureStoreAdapter({ driver: SecureStore, keys: ['session'] }), // SecureStore can't list keys
    ],
  },
  supports: [
    TanstackQuerySupport.configure({ client: queryClient }),
    SQLiteSupport.configure({ databases: [{ name: 'app.db', db: database }] }),
    ZustandSupport.configure(),
    // Needs EXPO_PUBLIC_PREVIEW_S3_URL. Without it the Preview tab says previews are not set up.
    PreviewSupport.configure({
      enabled: true,
      s3Config: { url: process.env.EXPO_PUBLIC_PREVIEW_S3_URL as string },
      devPreviewServers: true,
    }),
  ],
} satisfies DevtoolsConfig;
