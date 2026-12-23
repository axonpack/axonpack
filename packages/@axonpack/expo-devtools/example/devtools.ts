import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  asyncStorageAdapter,
  defineStorageAdapter,
  mmkvAdapter,
  secureStoreAdapter,
  type DevtoolsConfig,
} from '@axonpack/expo-devtools';
import PreviewSupport, { type PreviewConfig } from '@axonpack/expo-devtools/support/preview/v0';
import ReduxSupport from '@axonpack/expo-devtools/support/redux/v5';
import SQLiteSupport from '@axonpack/expo-devtools/support/sqlite/v3';
import TanstackQuerySupport from '@axonpack/expo-devtools/support/tanstack-query/v5';
import ZustandSupport from '@axonpack/expo-devtools/support/zustand/v5';
import { QueryClient } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import { createMMKV } from 'react-native-mmkv';

/**
 * MMKV's native module isn't in Expo Go and `createMMKV()` throws without it, so the example drops to
 * the other three stores rather than crashing at import. `bun run ios` gets you the real thing.
 */
function openMmkv() {
  try {
    return createMMKV({ id: 'devtools-example' });
  } catch {
    return null;
  }
}

export const mmkv = openMmkv();

/**
 * Enough of a schema to look at in the SQLite tab: a table with more rows than one page, a NULL, a
 * BLOB and a view. Seeded once, so the rows the tab's own queries write stay put across reloads.
 * Wrapped like MMKV above: on web expo-sqlite needs extra Metro setup this example doesn't have.
 */
function openDatabase() {
  try {
    const db = SQLite.openDatabaseSync('devtools-example.db');
    db.execSync(`
      CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, avatar BLOB);
      CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id), body TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
      CREATE VIEW IF NOT EXISTS note_counts AS
        SELECT users.name, COUNT(notes.id) AS notes FROM users LEFT JOIN notes ON notes.user_id = users.id GROUP BY users.id;
    `);
    if (db.getFirstSync<{ count: number }>('SELECT COUNT(*) AS count FROM users')?.count === 0) {
      db.runSync(
        "INSERT INTO users (name, email, avatar) VALUES ('Ada', 'ada@example.com', x'89504e47')"
      );
      db.runSync("INSERT INTO users (name, email) VALUES ('Linus', NULL)");
      for (let i = 1; i <= 120; i++) {
        db.runSync('INSERT INTO notes (user_id, body) VALUES (?, ?)', (i % 2) + 1, `Note ${i}`);
      }
    }
    return db;
  } catch {
    return null;
  }
}

export const database = openDatabase();

/** A second, tiny database so the SQLite tab's database dropdown has something to switch between. */
function openSettingsDatabase() {
  try {
    const db = SQLite.openDatabaseSync('devtools-settings.db');
    db.execSync(`
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      INSERT OR IGNORE INTO settings (key, value) VALUES ('theme', '{"mode":"dark","accent":"#a78bfa"}'), ('locale', 'en'), ('session', 'eyJ1c2VyIjoiYWRhIn0.c2lnbmVk');
    `);
    return db;
  } catch {
    return null;
  }
}

export const settingsDatabase = openSettingsDatabase();

/** Proves the escape hatch: a store of our own, no native dependency involved. */
export const memoryStore = new Map<string, string>();

export const SECURE_KEYS = ['session', 'pin'];

/** The clients the Query demo provides to its screens and the Query tab reads, as two names. */
export const queryClient = new QueryClient();
export const authQueryClient = new QueryClient();

const previewConfig: PreviewConfig = {
  enabled: true,
  s3Config: {
    url: process.env.EXPO_PUBLIC_PREVIEW_S3_URL as string,
    readAccessKeyId: process.env.EXPO_PUBLIC_PREVIEW_S3_READ_ACCESS_KEY_ID,
    readSecretAccessKey: process.env.EXPO_PUBLIC_PREVIEW_S3_READ_SECRET_ACCESS_KEY,
  },
  devPreviewServers: true,
};

export const devtoolsConfig = {
  defaultTheme: 'forest',
  themes: {
    midnight: { base: 'dark', colors: { accent: '#a78bfa' } },

    forest: {
      base: 'light',
      // The header is white, so the clock and icons over it have to be dark. The app's own light
      // status bar is restored when the panel closes.
      statusBarStyle: 'light',
      colors: {
        background: '#F1F1F1',
        toolbarBackground: '#2D5433', // the header, and the fill behind every chip
        toolbarOverlay: '#ECF1ED',
        border: '#D7DBE6',
        sectionTint: '#ECF1ED',
        textPrimary: '#4E4E4E',
        textSecondary: '#6E6E6E', // inactive tab labels, and all muted text
        accent: '#407648', // active tab, launcher, links, focus
        keyAccent: '#2D5433',
        pending: '#DC8118',
        success: '#5AAE4A',
        error: '#EC0041',
        warning: '#E9A95B',
        errorSurface: '#FDEAEC',
        warningSurface: '#E9A95B1F', // warning at 12%
        matchHighlight: '#EAB92559', // yellow at 35%
      },
    },
  },
  network: {
    disabledByDefault: false,
    // By kind of traffic, not by transport: requests, sockets and streams, however they were made.
    http: true,
    websocket: true,
    sse: true,
    // The Redaction buttons in NativeRequests and the WebSocket demo send these secrets on purpose.
    redactHeaders: ['x-api-key'],
    redact: (entry) =>
      entry.url.includes('skip-devtools')
        ? null
        : { ...entry, url: entry.url.replace(/token=[^&]+/, 'token=[redacted]') },
  },
  console: {
    disabledByDefault: false,
    context: {
      appInfo: { name: 'devtools-example', platform: 'expo', tabs: ['requests', 'console'] },
      double: (value: number) => value * 2,
    },
  },
  /**
   * `enableWhileDevtoolsDisabled` is what a real app would pair with `enabled: __DEV__`: the provider
   * mount is then safe to leave in unguarded, and a release build installs the crash handlers and
   * nothing else — no panel, no REPL, no request bodies. The example leaves `enabled` alone so every
   * tab works.
   */
  crash: {
    enableWhileDevtoolsDisabled: true,
    breadcrumbs: true,
    redact: (record) => ({
      ...record,
      message: record.message.replace(/token[=:]\s*\S+/gi, 'token=[redacted]'),
    }),
    onCrash: (record) => {},
  },
  navigation: {
    // A token in a param is what the hook is for: the demo pushes one on purpose.
    redact: (move) =>
      move.to?.params && 'token' in move.to.params
        ? { ...move, to: { ...move.to, params: { ...move.to.params, token: '[redacted]' } } }
        : move,
  },
  storage: {
    adapters: [
      asyncStorageAdapter({ driver: AsyncStorage }),
      ...(mmkv ? [mmkvAdapter({ driver: mmkv })] : []),
      // SecureStore cannot list its own keys, so it is told which ones to watch. Passed as a
      // function to show the other form: an app that keeps its own list is read on every refresh.
      secureStoreAdapter({ driver: SecureStore, keys: () => SECURE_KEYS }),
      defineStorageAdapter({
        name: 'In-memory',
        kind: 'sync',
        // Anything under `secret.` is never listed and never read — see `seedMemory`, which writes
        // one so the tab can be checked against it.
        blacklist: /^secret\./,
        getAllKeys: () => [...memoryStore.keys()],
        getItem: (key) => memoryStore.get(key) ?? null,
        setItem: (key, text) => {
          memoryStore.set(key, text);
        },
        removeItem: (key) => {
          memoryStore.delete(key);
        },
      }),
    ],
    // Shown as `[redacted]`: `auth:token` in every store that holds it, and SecureStore's `session`.
    redactKeys: ['auth:token', 'session'],
    // One field of a JSON value, and one key hidden outright, both in the in-memory store only.
    redact: (entry) => {
      if (entry.adapterId !== 'in-memory') return entry;
      if (entry.key === 'auth:refresh') return null;
      return entry.key === 'cache/user/1' && entry.text
        ? { ...entry, text: entry.text.replace(/"name":"[^"]*"/, '"name":"[redacted]"') }
        : entry;
    },
  },
  // Delete is on so the example can try it; an app leaves `allowDelete` out unless it wants it.
  fileSystem: { module: FileSystem, allowDelete: true },
  // Preview through the devtools: no PreviewProvider of the app's own, and a Preview tab in the
  // panel. Without EXPO_PUBLIC_PREVIEW_S3_URL in .env (see the preview example's .env.example) the
  // tab says previews aren't set up, and the dev preview servers still show.
  supports: [
    TanstackQuerySupport.configure({
      clients: [
        { name: 'app', client: queryClient },
        { name: 'auth', client: authQueryClient },
      ],
    }),
    // Try `SELECT * FROM nope` in the tab: the error comes back from SQLite instead of throwing. The
    // `session` row in settings shows redacted, since `storage.redactKeys` lists it.
    // The first is handed over open; the second by file name, which the tab opens with `client`.
    SQLiteSupport.configure({
      allowClear: true,
      client: SQLite,
      databases: [
        ...(database ? [{ name: 'devtools-example.db', db: database }] : []),
        ...(settingsDatabase ? [{ name: 'devtools-settings.db' }] : []),
      ],
    }),
    PreviewSupport.configure(previewConfig),
    // `analytics/*` never reaches the Redux tab; the Redux demo dispatches one to show it.
    ReduxSupport.configure({ deny: [/^analytics\//] }),
    ZustandSupport.configure(),
  ],
  // `satisfies` rather than a plain object: it is what checks `defaultTheme` against the themes
  // declared above, which is the job the old factory call used to do.
} satisfies DevtoolsConfig<'midnight' | 'forest'>;
