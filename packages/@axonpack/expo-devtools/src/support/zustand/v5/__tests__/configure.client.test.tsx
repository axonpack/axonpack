import { resetDevtoolsStart, startDevtools } from '../../../../client/start-devtools.client';
import type { ReactElement } from 'react';

import { SupportPanel } from '../../../../devtools-remote-tab/components/support-panel.component';
import { shownTabs } from '../../../../core/components/devtools-overlay/devtools-tab-bar.component';
import { devtoolsReadyStore } from '../../../../core/stores/devtools-ready.store';
import { supportsStore } from '../../../../core/stores/supports.store';
import { configure } from '../configure.client';
import { attachStore } from '../services/with-devtools.service';
import { zustandStore } from '../stores/zustand.store';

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
const store = () => ({
  getState: () => ({}),
  setState: () => {},
  subscribe: jest.fn(() => () => {}),
});

beforeEach(() => {
  resetDevtoolsStart();
  supportsStore.setSupports([]);
  zustandStore.reset();
  devtoolsReadyStore.reset();
});

describe('the Zustand support', () => {
  it('adds no tab and no topic when it is not in supports, and watches nothing', () => {
    const cart = store();
    attachStore(cart, { name: 'cart' });
    configure();
    startDevtools({ network: NO_NETWORK_PATCHES });

    expect(tabs()).not.toContain('zustand');
    expect(topics()).not.toContain('zustand');
    expect(cart.subscribe).not.toHaveBeenCalled();
  });

  it('adds its tab, topic and prompt name, and watches a store registered before the start', () => {
    const cart = store();
    attachStore(cart, { name: 'cart' });
    startDevtools({ network: NO_NETWORK_PATCHES, supports: [configure()] });

    expect(tabs()).toContain('zustand');
    expect(topics()).toContain('zustand');
    expect(supportsStore.getSupports()[0].context).toHaveProperty('zustand');
    expect(cart.subscribe).toHaveBeenCalledTimes(1);
  });

  it('gives React Native DevTools its panel', () => {
    const support = configure();
    expect(support.Panel).toBeDefined();
    expect((SupportPanel({ support }) as ReactElement).type).toBe(support.Panel);
  });

  it('watches nothing with the devtools off', () => {
    const cart = store();
    attachStore(cart, { name: 'cart' });
    startDevtools({ enabled: false, supports: [configure()] });

    expect(cart.subscribe).not.toHaveBeenCalled();
    expect(zustandStore.isActive()).toBe(false);
  });
});
