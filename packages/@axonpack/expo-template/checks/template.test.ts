import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const json = (file: string) => JSON.parse(read(file));
const pkg = json('package.json');

// The libraries the template ships. Adding one is a decision, so it has to be added here too.
const LIBRARIES = [
  '@axonpack/expo-devtools',
  '@axonpack/in-app-updates',
  '@axonpack/preview',
  '@expo/metro-runtime',
  '@tanstack/react-query',
  'expo',
  'expo-constants',
  'expo-dev-client',
  'expo-file-system',
  'expo-linking',
  'expo-router',
  'expo-secure-store',
  'expo-sqlite',
  'expo-status-bar',
  'expo-system-ui',
  'expo-updates',
  'react',
  'react-native',
  'react-native-mmkv',
  'react-native-nitro-modules',
  'react-native-safe-area-context',
  'react-native-screens',
  'zustand',
];

describe('expo-template', () => {
  test('ships the planned libraries and no others', () => {
    expect(Object.keys(pkg.dependencies).sort()).toEqual(LIBRARIES);
  });

  test('every version is a pin, a tilde or a caret range', () => {
    for (const [name, range] of Object.entries<string>({
      ...pkg.dependencies,
      ...pkg.devDependencies,
    })) {
      expect(range, name).toMatch(/^[~^]?\d+\.\d+\.\d+$/);
    }
  });

  test('the package major is the Expo SDK it targets', () => {
    expect(pkg.version.split('.')[0]).toBe(pkg.dependencies.expo.replace(/^\D*/, '').split('.')[0]);
  });

  test('an @axonpack range accepts the sibling version, or the one a changeset is about to release', () => {
    const pending = (name: string) =>
      readdirSync(join(root, '../../../.changeset')).some((file) =>
        readFileSync(join(root, '../../../.changeset', file), 'utf8').includes(`"${name}": minor`),
      );
    for (const name of LIBRARIES.filter((l) => l.startsWith('@axonpack/'))) {
      const sibling = json(`../${name.split('/')[1]}/package.json`).version as string;
      const range = pkg.dependencies[name] as string;
      const ok =
        Bun.semver.satisfies(sibling, range) ||
        (pending(name) &&
          Bun.semver.satisfies(
            range.slice(1),
            `>${sibling} <${Number(sibling.split('.')[0]) + 1}`,
          ));
      expect(ok, name).toBe(true);
    }
  });

  test('the devtools are on only in development', () => {
    expect(read('src/devtools.ts')).toContain('enabled: __DEV__,');
  });

  test('the devtools, the preview plugin and the metro wrap are wired', () => {
    expect(read('src/app/_layout.tsx')).toContain('<DevtoolsProvider config={devtoolsConfig}>');
    expect(json('app.json').expo.plugins).toContain('@axonpack/preview');
    expect(read('metro.config.js')).toContain('withDevtools(');
  });

  test('@/ points at src, where the routes live', () => {
    expect(json('tsconfig.json').compilerOptions.paths['@/*']).toEqual(['./src/*']);
    read('src/app/_layout.tsx');
  });

  test('the config files parse and the eas profiles extend a base', () => {
    for (const file of ['app.json', 'tsconfig.json', '.oxlintrc.json', '.oxfmtrc.json']) json(file);
    const { build } = json('eas.json');
    for (const [name, profile] of Object.entries<{ extends?: string }>(build)) {
      if (name !== 'base') expect(profile.extends, name).toBe('base');
    }
  });

  test('nothing from a client project is in it', () => {
    const files = ['package.json', 'app.json', 'eas.json', 'src/devtools.ts', 'README.md'];
    for (const file of files)
      expect(read(file).toLowerCase()).not.toMatch(/empathika|careapps|tuliptech/);
  });
});
