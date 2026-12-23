import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRef, useState } from 'react';
import { type HostInstance, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { PreviousToolChip } from './previous-tool-chip.component';
import { ToolPickerPopup } from './tool-picker-popup.component';
import {
  navigationStore,
  useNavigationStore,
} from '../../../features/navigation/stores/navigation.store';
import { queryStore, useQueryStore } from '../../../support/tanstack-query/v5/stores/query.store';
import {
  fileSystemStore,
  useFileSystemStore,
} from '../../../features/file-system/stores/file-system.store';
import { sqliteStore, useSQLiteStore } from '../../../support/sqlite/v3/stores/sqlite.store';
import { TOUCH_TARGET } from '../../constants/metrics.const';
import { appLogoStore, useAppLogoStore } from '../../stores/app-logo.store';
import { supportsStore, useSupportsStore } from '../../stores/supports.store';
import type { DevtoolsSupport } from '../../types/devtools-support.type';
import { makeThemedStyles, useThemeColors } from '../../utils/themed-styles.util';
import type { BubbleAnchor } from '../ui/anchored-bubble.ui';
import { AxonpackLogo } from '../ui/axonpack-logo.ui';
import type { MaterialIconName } from '../ui/icon-button.ui';

export type DevtoolsTab =
  | 'network'
  | 'console'
  | 'performance'
  | 'storage'
  | 'query'
  | 'sqlite'
  | 'files'
  | 'navigation'
  | 'crashes'
  | 'ai-usage'
  | 'debug';

export type TabEntry = { key: string; label: string; icon: MaterialIconName };

const TABS: (TabEntry & { key: DevtoolsTab })[] = [
  { key: 'network', label: 'Network', icon: 'swap-vert' },
  { key: 'console', label: 'Console', icon: 'terminal' },
  { key: 'performance', label: 'Performance', icon: 'speed' },
  { key: 'storage', label: 'Storage', icon: 'storage' },
  { key: 'query', label: 'Query', icon: 'cached' },
  { key: 'sqlite', label: 'SQLite', icon: 'table-chart' },
  { key: 'files', label: 'Files', icon: 'folder' },
  { key: 'navigation', label: 'Navigation', icon: 'alt-route' },
  { key: 'crashes', label: 'Crashes', icon: 'bug-report' },
  // The tab was called AI Usage. Its key, its panel id and its code in features/ai-usage keep that
  // name.
  { key: 'ai-usage', label: 'CLI', icon: 'smart-toy' },
  { key: 'debug', label: 'Debug', icon: 'construction' },
];

/**
 * The tabs to offer. One given `false` is left out: the app has nothing it could ever show there.
 * The supports' tabs go before Crashes.
 */
export function shownTabs(
  available: Partial<Record<DevtoolsTab, boolean>>,
  supports: DevtoolsSupport[] = []
): TabEntry[] {
  const tabs: TabEntry[] = TABS.filter(({ key }) => available[key] !== false);
  const crashes = tabs.findIndex(({ key }) => key === 'crashes');
  tabs.splice(
    crashes,
    0,
    ...supports.map(({ id, title, icon }) => ({ key: id, label: title, icon }))
  );
  return tabs;
}

/** The tool to offer going back to: the one open before, while it is still on the list. */
export function previousTool(
  tabs: TabEntry[],
  previous: string | null,
  current: string | undefined
): TabEntry | undefined {
  return previous === current ? undefined : tabs.find(({ key }) => key === previous);
}

/**
 * The panel header's left side: the app's logo, then the open tool as a button. The button opens a
 * bubble with every tool in a grid. After the first switch, the tool open before follows it.
 */
export function DevtoolsTabBar({
  tab,
  onChange,
  badges,
}: {
  tab: string;
  onChange: (tab: string) => void;

  badges?: Partial<Record<string, number>>;
}) {
  const styles = useStyles();
  const COLORS = useThemeColors();
  // Tabs that are not always there: an app with no router, or one that handed over no TanStack
  // Query client.
  const routerKind = useNavigationStore(navigationStore.getRouterKind);
  const hasQueryClient = useQueryStore(queryStore.hasClient);
  const hasDatabases = useSQLiteStore(sqliteStore.hasDatabases);
  const hasFileSystem = useFileSystemStore(fileSystemStore.hasFileSystem);
  const supports = useSupportsStore(supportsStore.getSupports);
  const logo = useAppLogoStore(appLogoStore.getLogo);
  const tabs = shownTabs(
    {
      navigation: routerKind !== null,
      query: hasQueryClient,
      sqlite: hasDatabases,
      files: hasFileSystem,
    },
    supports
  );
  const current = tabs.find(({ key }) => key === tab) ?? tabs[0];
  // Another tool has something new: a dot on the button says so while the bubble is shut.
  const otherHasBadge = tabs.some(({ key }) => key !== current?.key && badges?.[key]);

  const trigger = useRef<HostInstance>(null);
  const [anchor, setAnchor] = useState<BubbleAnchor | null>(null);
  const [previous, setPrevious] = useState<string | null>(null);
  // Followed from the tab shown rather than from `select`, since another tab can switch it too: the
  // Files tab opens a database in SQLite.
  const [shownKey, setShownKey] = useState(current?.key);
  if (current && current.key !== shownKey) {
    setPrevious(shownKey ?? null);
    setShownKey(current.key);
  }
  const back = previousTool(tabs, previous, current?.key);
  const select = onChange;
  const open = () =>
    trigger.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));

  return (
    <View style={styles.row}>
      {logo ? (
        <Image source={logo} style={styles.logo} accessibilityLabel="App logo" />
      ) : (
        <AxonpackLogo size={24} />
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        {current ? (
          <Pressable
            ref={trigger}
            onPress={open}
            accessibilityRole="button"
            accessibilityLabel={`${current.label}, choose a tool`}
            style={styles.trigger}>
            <View style={styles.triggerTint} />
            <MaterialIcons name={current.icon} size={16} color={COLORS.toolbarTextActive} />
            <Text style={styles.label} numberOfLines={1}>
              {current.label}
            </Text>
            {badges?.[current.key] ? <Text style={styles.badge}>{badges[current.key]}</Text> : null}
            {otherHasBadge ? <View style={styles.dot} /> : null}
            <MaterialIcons
              name={anchor ? 'expand-less' : 'expand-more'}
              size={18}
              color={COLORS.toolbarText}
            />
          </Pressable>
        ) : null}
        {back ? <PreviousToolChip tool={back} onPress={() => select(back.key)} /> : null}
      </ScrollView>
      <ToolPickerPopup
        anchor={anchor}
        tabs={tabs}
        tab={current?.key ?? tab}
        badges={badges}
        onSelect={select}
        onClose={() => setAnchor(null)}
      />
    </View>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: TOUCH_TARGET.min,
  },
  chips: {
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 24,
    height: 24,
    borderRadius: 5,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: TOUCH_TARGET.dense,
    paddingHorizontal: 10,
    paddingVertical: 0,
    borderRadius: 9,
  },
  // A wash of the header's own text colour, so the chip reads on any header, light or dark.
  triggerTint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 9,
    backgroundColor: COLORS.toolbarText,
    opacity: 0.14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.toolbarTextActive,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.error,
  },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
    backgroundColor: COLORS.error,
    borderRadius: 8,
    minWidth: 16,
    textAlign: 'center',
    paddingHorizontal: 5,
    paddingVertical: 1,
    overflow: 'hidden',
  },
}));
