import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DevtoolsTabBar } from './devtools-tab-bar.component';
import { MetroStrip } from './metro-strip.component';
import { SupportTab } from './support-tab.component';
import { ThemePicker } from './theme-picker.component';
import { AiUsageView } from '../../../features/ai-usage/components/ai-usage-view.component';
import { ConsoleView } from '../../../features/console/components/console-view.component';
import {
  consoleLogStore,
  useConsoleLogStore,
} from '../../../features/console/stores/console-log.store';
import { CrashInspectionSheet } from '../../../features/crash/components/crash-inspection-sheet.component';
import { CrashView } from '../../../features/crash/components/crash-view.component';
import { crashStore, useCrashStore } from '../../../features/crash/stores/crash.store';
import { DebugView } from '../../../features/debug/components/debug-view.component';
import { NavigationView } from '../../../features/navigation/components/navigation-view.component';
import { NetworkView } from '../../../features/network/components/network-view.component';
import { PerformanceView } from '../../../features/performance/components/performance-view.component';
import { FileSystemView } from '../../../features/file-system/components/file-system-view.component';
import { SQLiteView } from '../../../features/sqlite/components/sqlite-view.component';
import { QueryView } from '../../../features/query/components/query-view.component';
import { StorageView } from '../../../features/storage/components/storage-view.component';
import { HIT_SLOP } from '../../constants/metrics.const';
import { devtoolsTabStore } from '../../stores/devtools-tab.store';
import { supportsStore, useSupportsStore } from '../../stores/supports.store';
import { makeThemedStyles, useThemeColors } from '../../utils/themed-styles.util';
import { IconButton } from '../ui/icon-button.ui';

export function DevtoolsPanel({ onClose }: { onClose: () => void }) {
  const styles = useStyles();
  const COLORS = useThemeColors();
  /**
   * The header carries the top inset rather than the panel around it, so the area behind the status
   * bar is painted the toolbar's colour. Painted by the panel background instead, it read as a strip
   * of a different colour above the header.
   */
  const insets = useSafeAreaInsets();

  const [tab, setTab] = useState(devtoolsTabStore.get);
  const supports = useSupportsStore(supportsStore.getSupports);
  // Crashes as well as errors: a crash is its own level now, and counting only `error` quietly
  // stopped the badge reporting the very rows most worth walking over to. Counted by the store so
  // this subscribes to the number, not to the log — every tab stays mounted, so re-rendering here
  // on every line the app logs re-renders all of them.
  const consoleErrorCount = useConsoleLogStore(consoleLogStore.getErrorCount);
  const crashRecords = useCrashStore(crashStore.getSnapshot);

  const unseenCrashCount = useMemo(
    () => crashRecords.filter((record) => !record.seen).length,
    [crashRecords]
  );

  const tabContent = useMemo(() => {
    switch (tab) {
      case 'network':
        return <NetworkView />;
      case 'console':
        return <ConsoleView />;
      case 'performance':
        return <PerformanceView />;
      case 'storage':
        return <StorageView />;
      case 'query':
        return <QueryView />;
      case 'sqlite':
        return <SQLiteView />;
      case 'files':
        return <FileSystemView />;
      case 'navigation':
        return <NavigationView />;
      case 'crashes':
        return <CrashView />;
      case 'ai-usage':
        return <AiUsageView />;
      case 'debug':
        return <DebugView />;
      default: {
        const support = supports.find(({ id }) => id === tab);
        return support ? <SupportTab support={support} /> : null;
      }
    }
  }, [tab, supports]);

  return (
    <View style={styles.panel}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <DevtoolsTabBar
          tab={tab}
          onChange={(next) => {
            setTab(next);
            devtoolsTabStore.set(next);
          }}
          badges={{ console: consoleErrorCount, crashes: unseenCrashCount }}
        />
        <ThemePicker />
        <IconButton
          name="close"
          color={COLORS.toolbarText}
          onPress={onClose}
          hitSlop={HIT_SLOP.default}
        />
      </View>
      <MetroStrip />

      <View style={styles.tabPanel}>{tabContent}</View>

      <CrashInspectionSheet />
    </View>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  panel: {
    flex: 1,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: COLORS.toolbarBackground,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tabPanel: {
    flex: 1,
  },
  hiddenTabPanel: {
    display: 'none',
  },
}));
