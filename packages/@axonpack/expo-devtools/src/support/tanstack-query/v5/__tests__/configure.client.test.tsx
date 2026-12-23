import { QueryClient } from '@tanstack/query-core';

import { setTwice } from '../../../../client/legacy-query-sqlite-config.service';
import { resetDevtoolsStart, startDevtools } from '../../../../client/start-devtools.client';
import { shownTabs } from '../../../../core/components/devtools-overlay/devtools-tab-bar.component';
import { devtoolsReadyStore } from '../../../../core/stores/devtools-ready.store';
import { supportsStore } from '../../../../core/stores/supports.store';
import { configure } from '../configure.client';
import { queryStore } from '../stores/query.store';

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
  queryStore.setClients([]);
  error = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  error.mockRestore();
});

describe('the Query support', () => {
  it('adds no tab and no topic when neither way is used', () => {
    startDevtools({ network: NO_NETWORK_PATCHES });
    expect(tabs()).not.toContain('query');
    expect(topics()).not.toContain('query');
  });

  it('adds its tab and topic from supports', () => {
    const client = new QueryClient();
    startDevtools({ network: NO_NETWORK_PATCHES, supports: [configure({ client })] });
    expect(tabs()).toContain('query');
    expect(topics()).toContain('query');
    expect(queryStore.getClients()).toEqual([{ name: 'default', client }]);
  });

  it('keeps the first of two clients with one name', () => {
    const app = new QueryClient();
    configure({
      clients: [
        { name: 'app', client: app },
        { name: 'app', client: new QueryClient() },
      ],
    });
    expect(queryStore.getClients()).toEqual([{ name: 'app', client: app }]);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('turns the deprecated query key into the same support', () => {
    const client = new QueryClient();
    startDevtools({ network: NO_NETWORK_PATCHES, query: { client } });
    expect(ofId('query')).toHaveLength(1);
    expect(topics()).toContain('query');
    expect(queryStore.getClients()).toEqual([{ name: 'default', client }]);
    expect(error).not.toHaveBeenCalled();
  });

  it('uses the support over the deprecated key, once, and says so', () => {
    const client = new QueryClient();
    startDevtools({
      network: NO_NETWORK_PATCHES,
      query: { client: new QueryClient() },
      supports: [configure({ client })],
    });
    expect(ofId('query')).toHaveLength(1);
    expect(queryStore.getClients()[0].client).toBe(client);
    const twice = setTwice('query', 'Query', 'tanstack-query/v5');
    expect(error.mock.calls.filter(([message]) => message === twice)).toHaveLength(1);
  });

  it('does nothing with the devtools off', () => {
    startDevtools({ enabled: false, query: { client: new QueryClient() } });
    expect(ofId('query')).toEqual([]);
  });
});
