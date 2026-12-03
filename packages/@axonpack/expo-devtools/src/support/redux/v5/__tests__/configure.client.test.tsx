import type { ReactElement } from 'react';

import { REDUX_SET_TWICE } from '../../../../client/legacy-redux-config.service';
import { resetDevtoolsStart, startDevtools } from '../../../../client/start-devtools.client';
import { SupportPanel } from '../../../../devtools-remote-tab/components/support-panel.component';
import { shownTabs } from '../../../../core/components/devtools-overlay/devtools-tab-bar.component';
import { devtoolsReadyStore } from '../../../../core/stores/devtools-ready.store';
import { supportsStore } from '../../../../core/stores/supports.store';
import { configure } from '../configure.client';
import { reduxStore } from '../stores/redux.store';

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
const reduxSupports = () => supportsStore.getSupports().filter(({ id }) => id === 'redux');

let error: jest.SpyInstance;

beforeEach(() => {
  resetDevtoolsStart();
  supportsStore.setSupports([]);
  reduxStore.reset();
  devtoolsReadyStore.reset();
  error = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  error.mockRestore();
});

describe('the Redux support', () => {
  it('adds no tab and no topic when neither way is used', () => {
    startDevtools({ network: NO_NETWORK_PATCHES });
    expect(tabs()).not.toContain('redux');
    expect(topics()).not.toContain('redux');
  });

  it('adds its tab, topic and prompt name from supports', () => {
    startDevtools({ network: NO_NETWORK_PATCHES, supports: [configure({ deny: ['tick'] })] });
    expect(tabs()).toContain('redux');
    expect(topics()).toContain('redux');
    expect(reduxSupports()[0].context).toHaveProperty('redux');
    expect(reduxStore.getDenyList()).toEqual(['tick']);
    expect(reduxStore.isEnabled()).toBe(true);
  });

  it('gives React Native DevTools its panel', () => {
    const support = configure();
    expect(support.Panel).toBeDefined();
    expect((SupportPanel({ support }) as ReactElement).type).toBe(support.Panel);
  });

  it('turns the deprecated redux key into the same support', () => {
    startDevtools({ network: NO_NETWORK_PATCHES, redux: { deny: ['old'] } });
    expect(reduxSupports()).toHaveLength(1);
    expect(tabs()).toContain('redux');
    expect(reduxStore.getDenyList()).toEqual(['old']);
    expect(error).not.toHaveBeenCalled();
  });

  it('shows the tab for a store using the main entry enhancer with no config', () => {
    reduxStore.attach({ getState: () => ({}), dispatch: () => undefined });
    startDevtools({ network: NO_NETWORK_PATCHES });
    expect(reduxSupports()).toHaveLength(1);
  });

  it('uses the support over the deprecated key, once, and says so', () => {
    startDevtools({
      network: NO_NETWORK_PATCHES,
      redux: { deny: ['old'] },
      supports: [configure({ deny: ['new'] })],
    });
    expect(reduxSupports()).toHaveLength(1);
    expect(reduxStore.getDenyList()).toEqual(['new']);
    expect(error.mock.calls.filter(([message]) => message === REDUX_SET_TWICE)).toHaveLength(1);
  });

  it('does nothing with the devtools off', () => {
    startDevtools({ enabled: false, redux: { deny: ['old'] } });
    expect(reduxSupports()).toEqual([]);
    expect(reduxStore.isEnabled()).toBe(false);
  });
});
