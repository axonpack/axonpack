import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { 'react-native': 'react-native-web' }, dedupe: ['react'] },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
