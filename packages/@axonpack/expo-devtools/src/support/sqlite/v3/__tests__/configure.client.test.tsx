import type { ReactElement } from 'react';

import { setTwice } from '../../../../client/legacy-query-sqlite-config.service';
import { resetDevtoolsStart, startDevtools } from '../../../../client/start-devtools.client';
import { shownTabs } from '../../../../core/components/devtools-overlay/devtools-tab-bar.component';
import { devtoolsReadyStore } from '../../../../core/stores/devtools-ready.store';
import { supportsStore } from '../../../../core/stores/supports.store';
import { SupportPanel } from '../../../../devtools-remote-tab/components/support-panel.component';
import { configure } from '../configure.client';
import { sqliteStore } from '../stores/sqlite.store';

jest.mock('../../../../features/crash/services/native-crash.service', () => ({
  persistCrashRecord: () => {},
  isNativeCrashCaptureAvailable: () => false,
  installNativeCrashHandler: () => {},
  drainNativeCrashRecords: () => [],
  readNativeDeviceInfo: () => ({}),
}));
// The panel pulls in a WebView, which has no native module here, and none of it is drawn.
jest.mock('../../../../core/components/devtools-overlay/devtools-overlay.component', () => ({
  DevtoolsOverlay: () => null,
}));
// The icon font pulls in expo-asset, which jest can't resolve, and no icon is drawn here.
jest.mock('@expo/vector-icons/MaterialIcons', () => () => null);

const NO_NETWORK_PATCHES = { http: false };

const tabs = () => shownTabs({}, supportsStore.getSupports()).map((tab) => tab.key);
const topics = (): string[] =>
  (globalThis as any).__AXONPACK_AGENT__
    .hello()
    .topics.map((topic: { name: string }) => topic.name);
const ofId = (id: string) => supportsStore.getSupports().filter((support) => support.id === id);

let error: jest.SpyInstance;

beforeEach(() => {
  resetDevtoolsStart();
  supportsStore.setSupports([]);
  devtoolsReadyStore.reset();
  sqliteStore.reset();
  error = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  error.mockRestore();
});

const db = { getAllAsync: async () => [] };
const client = { openDatabaseAsync: async () => db };

describe('the SQLite support', () => {
  it('adds no tab when neither way is used', () => {
    startDevtools({ network: NO_NETWORK_PATCHES });
    expect(tabs()).not.toContain('sqlite');
  });

  it('adds its tab and its React Native DevTools panel from supports', () => {
    startDevtools({
      network: NO_NETWORK_PATCHES,
      supports: [configure({ databases: [{ name: 'app.db', db }] })],
    });
    expect(tabs()).toContain('sqlite');
    const [support] = ofId('sqlite');
    expect((SupportPanel({ support }) as ReactElement).type).toBe(support.Panel);
    expect(sqliteStore.getState().databases.map(({ name }) => name)).toEqual(['app.db']);
  });

  it('opens a file from the Files tab only with a client', async () => {
    expect(configure({ databases: [{ name: 'app.db', db }] }).openDatabaseFile).toBeUndefined();
    const support = configure({ client });
    await support.openDatabaseFile?.('orders.db', 'file:///docs/');
    expect(sqliteStore.getState().databases.map(({ name }) => name)).toEqual(['orders.db']);
  });

  it('turns the deprecated sqlite key into the same support', () => {
    startDevtools({ network: NO_NETWORK_PATCHES, sqlite: { client, allowClear: true } });
    expect(ofId('sqlite')).toHaveLength(1);
    expect(ofId('sqlite')[0].openDatabaseFile).toBeDefined();
    expect(error).not.toHaveBeenCalled();
  });

  it('uses the support over the deprecated key, once, and says so', () => {
    startDevtools({
      network: NO_NETWORK_PATCHES,
      sqlite: { client },
      supports: [configure({ databases: [{ name: 'new.db', db }] })],
    });
    expect(ofId('sqlite')).toHaveLength(1);
    expect(sqliteStore.getState().databases.map(({ name }) => name)).toEqual(['new.db']);
    const twice = setTwice('sqlite', 'SQLite', 'sqlite/v3');
    expect(error.mock.calls.filter(([message]) => message === twice)).toHaveLength(1);
  });

  it('does nothing with the devtools off', () => {
    startDevtools({ enabled: false, sqlite: { client } });
    expect(ofId('sqlite')).toEqual([]);
  });
});
