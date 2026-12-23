import { DevtoolsProvider } from '@axonpack/expo-devtools';
import { UpdatePrompt } from '@axonpack/in-app-updates';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { devtoolsConfig, queryClient } from '@/devtools';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {/* Mount once, at the root. Devtools are off in release builds, see src/devtools.ts. */}
      <DevtoolsProvider config={devtoolsConfig}>
        <QueryClientProvider client={queryClient}>
          <Stack />
          {/* Asks the user to update when the store has a newer version. */}
          <UpdatePrompt />
        </QueryClientProvider>
      </DevtoolsProvider>
    </ThemeProvider>
  );
}
