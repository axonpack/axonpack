import { DevtoolsProvider } from '@axonpack/expo-devtools';
import { UpdatePrompt } from '@axonpack/in-app-updates';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { devtoolsConfig } from '../devtools';
import { queryClient } from '../lib/query-client';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <DevtoolsProvider config={devtoolsConfig}>
      <QueryClientProvider client={queryClient}>
        {children}
        {/* Asks the user to update when the store has a newer version. */}
        <UpdatePrompt />
      </QueryClientProvider>
    </DevtoolsProvider>
  );
}
