import { DevtoolsProvider } from '@axonpack/expo-devtools';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { ConsoleDemo } from './components/ConsoleDemo';
import { CrashDemo } from './components/CrashDemo';
import { FileSystemDemo } from './components/FileSystemDemo';
import { NavigationDemo } from './components/NavigationDemo';
import { PerformanceDemo } from './components/PerformanceDemo';
import { QueryDemo } from './components/QueryDemo';
import { ReduxDemo } from './components/ReduxDemo';
import { RequestsScreen } from './components/RequestsScreen';
import { StorageDemo } from './components/StorageDemo';
import { TabBar } from './components/TabBar';
import { ZustandDemo } from './components/ZustandDemo';
import { devtoolsConfig } from './devtools';

const TABS = [
  { key: 'requests' as const, label: 'Requests' },
  { key: 'console' as const, label: 'Console' },
  { key: 'performance' as const, label: 'Performance' },
  { key: 'storage' as const, label: 'Storage' },
  { key: 'query' as const, label: 'Query' },
  { key: 'files' as const, label: 'Files' },
  { key: 'navigation' as const, label: 'Navigation' },
  { key: 'redux' as const, label: 'Redux' },
  { key: 'zustand' as const, label: 'Zustand' },
  { key: 'crash' as const, label: 'Crash' },
];

export default function App() {
  const [tab, setTab] = useState<
    | 'requests'
    | 'console'
    | 'performance'
    | 'storage'
    | 'query'
    | 'files'
    | 'navigation'
    | 'redux'
    | 'zustand'
    | 'crash'
  >('requests');

  return (
    // The container wraps the app and the provider sits inside it, which is what lets the Navigation
    // tab find the container on its own. The navigator only mounts in the Navigation tab; the tab
    // starts recording when it does.
    <NavigationContainer>
      <DevtoolsProvider
        config={devtoolsConfig}
        size={52}
        color="#ffffff"
        iconColor="#1a73e8"
        showFloatingButton={true}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.safeArea}>
            <TabBar tabs={TABS} activeKey={tab} onChange={setTab} />
            {tab === 'requests' ? <RequestsScreen /> : null}
            {tab === 'console' ? <ConsoleDemo /> : null}
            {tab === 'performance' ? <PerformanceDemo /> : null}
            {tab === 'storage' ? <StorageDemo /> : null}
            {tab === 'query' ? <QueryDemo /> : null}
            {tab === 'files' ? <FileSystemDemo /> : null}
            {tab === 'navigation' ? <NavigationDemo /> : null}
            {tab === 'redux' ? <ReduxDemo /> : null}
            {tab === 'zustand' ? <ZustandDemo /> : null}
            {tab === 'crash' ? <CrashDemo /> : null}
            <StatusBar style="auto" />
          </SafeAreaView>
        </SafeAreaProvider>
      </DevtoolsProvider>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
