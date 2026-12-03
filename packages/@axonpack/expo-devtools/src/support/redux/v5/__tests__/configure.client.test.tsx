import { resetDevtoolsStart, startDevtools } from '../../../../client/start-devtools.client';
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

beforeEach(() => {
  resetDevtoolsStart();
  supportsStore.setSupports([]);
  reduxStore.reset();
  devtoolsReadyStore.reset();
});

describe('the Redux support', () => {
  it('adds no tab and no topic when it is not in supports', () => {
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
});
