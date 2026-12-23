import { PANELS } from '../../../../devtools-remote-tab/constants/panels.const';
import { previousTool, shownTabs } from '../devtools-tab-bar.component';
import { gridColumns } from '../tool-picker-popup.component';

// The icon font pulls in expo-asset, which jest can't resolve, and no icon is drawn here.
jest.mock('@expo/vector-icons/MaterialIcons', () => () => null);

const keys = (...args: Parameters<typeof shownTabs>) => shownTabs(...args).map((t) => t.key);

describe('shownTabs', () => {
  it('puts each support tab before Crashes', () => {
    const tabs = keys({}, [{ id: 'extra', title: 'Extra', icon: 'rule' }]);
    expect(tabs.indexOf('extra')).toBe(tabs.indexOf('crashes') - 1);
    expect(tabs.indexOf('extra')).toBe(tabs.indexOf('navigation') + 1);
  });

  it('leaves out every tab the app has nothing for', () => {
    expect(keys({ navigation: false, query: false, sqlite: false, files: false })).toEqual([
      'network',
      'console',
      'performance',
      'storage',
      'crashes',
      'ai-usage',
      'debug',
    ]);
  });
});

it('calls the tab CLI in the app and in React Native DevTools', () => {
  expect(shownTabs({}).find((tab) => tab.key === 'ai-usage')?.label).toBe('CLI');
  expect(PANELS.find((panel) => panel.id === 'ai-usage')?.title).toBe('CLI');
});

it('lays the tool grid out in two columns on a phone and three on a wide screen', () => {
  expect(gridColumns(390)).toBe(2);
  expect(gridColumns(844)).toBe(3);
});

it('offers the tool open before once there is one, and drops it when its support goes', () => {
  const tabs = shownTabs({}, [{ id: 'extra', title: 'Extra', icon: 'rule' }]);
  expect(previousTool(tabs, null, 'storage')).toBeUndefined();
  expect(previousTool(tabs, 'storage', 'performance')?.label).toBe('Storage');
  // Going back swaps the two, so the chip then offers Performance.
  expect(previousTool(tabs, 'performance', 'storage')?.label).toBe('Performance');
  expect(previousTool(tabs, 'storage', 'storage')).toBeUndefined();
  expect(previousTool(shownTabs({}), 'extra', 'storage')).toBeUndefined();
});
