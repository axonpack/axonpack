#!/usr/bin/env node
/**
 * Creates the files for a new support, with a small working demo in each: a store, a tab, a shared
 * row, a command line topic and a test. The layout is the one in `src/support/README.md`.
 *
 *   node internal/module_scripts/new-support.js <name> <major> [--package <npm-name>]
 *
 * With `--package`, `configure()` loads that package in an optional `try` and checks its major.
 * Without it, the support is structural (it loads nothing), like Redux and Zustand.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const skipExport = args.includes('--skip-export');
if (skipExport) args.splice(args.indexOf('--skip-export'), 1);
const flag = args.indexOf('--package');
const packageName = flag === -1 ? undefined : args.splice(flag, 2)[1];
const [name, major] = args;

const fail = (message) => {
  console.error(`new-support: ${message}`);
  process.exit(1);
};

if (!name || !major) fail('usage: new-support.js <name> <major> [--package <npm-name>]');
if (!/^[a-z][a-z0-9-]*$/.test(name)) fail('<name> is lowercase letters, digits and dashes');
if (!/^\d+$/.test(major)) fail('<major> is the supported package major, such as 5');
if (packageName && !/^(@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(packageName)) fail('bad --package name');

const dir = path.join(root, 'src', 'support', name, `v${major}`);
if (fs.existsSync(dir)) fail(`${path.relative(root, dir)} already exists`);

const pascal = name.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
const camel = pascal[0].toLowerCase() + pascal.slice(1);
const title = pascal;
const upper = name.replace(/-/g, '_').toUpperCase();

const files = {};

files['index.ts'] = `import { configure } from './configure.client';
import { useSupport } from './stores/${name}-support.store';
import type { ${pascal}Config, ${pascal}SupportData } from './types/${name}-support.type';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { configure, useSupport };
export type { ${pascal}Config, ${pascal}SupportData } from './types/${name}-support.type';

/**
 * The named exports as one object, so \`import ${pascal}Support from\` and
 * \`import * as ${pascal}Support from\` work the same way. Types are named exports only.
 */
const ${pascal}Support = { configure, useSupport } satisfies DevtoolsSupportModule<
  ${pascal}Config | undefined,
  ${pascal}SupportData
>;
export default ${pascal}Support;
`;

const loader = packageName
  ? `
export const ${upper}_NOT_INSTALLED =
  "The devtools config sets up ${name}, but ${packageName} isn't installed. Install it with " +
  '\`npx expo install ${packageName}\` and rebuild the app.';

const majorOf = (version: string) => version.split('.')[0];

export const ${camel}WrongMajor = (version: string) =>
  \`The devtools config uses @axonpack/expo-devtools/support/${name}/v\${SUPPORTED_MAJOR}, which is \` +
  \`for ${packageName} \${SUPPORTED_MAJOR}.x, but ${packageName} \${version} is installed. \` +
  \`Import the support from \\\`@axonpack/expo-devtools/support/${name}/v\${majorOf(version)}\\\` instead.\`;

/**
 * The package is an optional peer, so it may not be there. Each \`require\` sits directly inside the
 * \`try\` at module scope: Metro then treats a missing package as a throw here, not a build error,
 * and a package whose own load throws lands in the \`catch\` too. The version comes first, so a
 * package whose own load throws still gets its major checked.
 */
let version: string | undefined;
let loaded: unknown;
try {
  version = require('${packageName}/package.json').version;
  loaded = require('${packageName}');
} catch {
  // Not installed. \`configure\` reports it.
}
`
  : '';

const guard = packageName
  ? `  if (version && majorOf(version) !== SUPPORTED_MAJOR) {
    return { ...tab, error: ${camel}WrongMajor(version) };
  }
  if (!loaded) return { ...tab, error: ${upper}_NOT_INSTALLED };
`
  : '';

files['configure.client.tsx'] = `import { ${pascal}Tab } from './components/app/${name}-tab.component';
import { ${camel}Agent } from './constants/${name}-agent.const';
import { ${camel}SupportStore } from './stores/${name}-support.store';
import type { ${pascal}Config } from './types/${name}-support.type';
import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';

${packageName ? `/** This entry is for ${packageName} ${major}.x. A new major gets its own entry. */\nconst SUPPORTED_MAJOR = '${major}';\n` : ''}${loader}${packageName ? '\n' : ''}/**
 * Sets ${name} up through the devtools: a ${title} tab joins the panel and a \`${name}\` topic joins
 * the \`devtools\` command line tool. Pass the result in the devtools config's \`supports\`. It never
 * throws: a support that can't run returns \`error\`, which the start logs and the tab shows.
 */
export function configure(config: ${pascal}Config = {}): DevtoolsSupport {
  const tab = { id: '${name}', title: '${title}', icon: 'data-object' } as const;
${guard}  ${camel}SupportStore.setState({ greeting: config.greeting ?? 'Hello from ${name}' });
  return {
    ...tab,
    // Add \`Provider\` when the support needs a wrapper around the app, and \`Panel\` (with
    // components/panel/) when it has a React Native DevTools view.
    Tab: ${pascal}Tab,
    topic: ${camel}Agent,
    context: {
      ${camel}: {
        get greeting() {
          return ${camel}SupportStore.getState().greeting;
        },
      },
    },
  };
}
`;

files[`types/${name}-support.type.ts`] = `/** What the app hands \`configure\`. Replace the demo field with the support's real options. */
export type ${pascal}Config = { greeting?: string };

/** What \`useSupport()\` returns. Replace the demo field with what the tab and the topic show. */
export type ${pascal}SupportData = { greeting: string };
`;

files[`stores/${name}-support.store.ts`] = `import { createAxonStore } from '../../../../core/stores/axon.store';
import type { ${pascal}SupportData } from '../types/${name}-support.type';

export const ${camel}SupportStore = createAxonStore<${pascal}SupportData, object>(
  { greeting: '' },
  () => ({})
);

/** The hook every support entry exports under this name. */
export const useSupport = ${camel}SupportStore.useStore;
`;

files[`constants/${name}-agent.const.ts`] = `import type { AgentTopic } from '../../../../agent/constants/agent-topics.const';
import { ${camel}SupportStore } from '../stores/${name}-support.store';

type ${pascal}Row = { id: string; text: string };

/** One row per thing the topic lists. The demo has a single row. */
export const ${camel}Agent: AgentTopic<${pascal}Row> = {
  name: '${name}',
  about: 'The ${name} demo row',
  rows: () => {
    const { greeting } = ${camel}SupportStore.getState();
    return greeting ? [{ id: 'greeting', text: greeting }] : [];
  },
  fields: {
    id: (row) => row.id,
    t: () => undefined,
    text: (row) => row.text,
  },
  show: ['id', 'text'],
};
`;

files[`components/shared/${name}-row.component.tsx`] = `import { StyleSheet, Text, View } from 'react-native';

import { makeThemedStyles } from '../../../../../core/utils/themed-styles.util';

/** A piece both surfaces draw. Delete this folder if nothing is shared. */
export function ${pascal}Row({ text }: { text: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  row: { padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: COLORS.border },
  text: { fontSize: 13, color: COLORS.textPrimary },
}));
`;

files[`components/app/${name}-tab.component.tsx`] = `import { View } from 'react-native';

import { ${pascal}Row } from '../shared/${name}-row.component';
import { useSupport } from '../../stores/${name}-support.store';

/** The ${title} tab in the on-device panel. */
export function ${pascal}Tab() {
  const greeting = useSupport((state) => state.greeting);
  return (
    <View style={{ flex: 1 }}>
      <${pascal}Row text={greeting} />
    </View>
  );
}
`;

files['__tests__/configure.client.test.tsx'] = `${
  packageName
    ? `/** A fresh module registry where ${packageName} is a fake at \`version\`, or missing. */
function load(installed: boolean, version = '${major}.0.0') {
  jest.resetModules();
  const ifInstalled = <T,>(module: T) => {
    if (!installed) throw new Error("Cannot find module '${packageName}'");
    return module;
  };
  jest.doMock('${packageName}/package.json', () => ifInstalled({ version }), { virtual: true });
  jest.doMock('${packageName}', () => ifInstalled({}), { virtual: true });
  return require('../configure.client') as typeof import('../configure.client');
}
`
    : `function load() {
  jest.resetModules();
  return require('../configure.client') as typeof import('../configure.client');
}
`
}
describe('${name} v${major} support', () => {
  it('returns a tab and a topic', () => {
    const { configure } = load(${packageName ? 'true' : ''});
    const support = configure({ greeting: 'Hi' });
    expect(support.error).toBeUndefined();
    expect(support.id).toBe('${name}');
    expect(support.Tab).toBeDefined();
    expect(support.topic?.rows()).toEqual([{ id: 'greeting', text: 'Hi' }]);
  });
${
  packageName
    ? `
  it('reports a missing package without throwing', () => {
    const { configure, ${upper}_NOT_INSTALLED } = load(false);
    expect(configure().error).toBe(${upper}_NOT_INSTALLED);
  });

  it('reports another major without throwing', () => {
    const { configure } = load(true, '${Number(major) + 1}.0.0');
    expect(configure().error).toContain('${packageName} ${Number(major) + 1}.0.0');
  });
`
    : ''
}});
`;

for (const [file, content] of Object.entries(files)) {
  const target = path.join(dir, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

const packageJsonPath = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const entry = `./support/${name}/v${major}`;
if (!skipExport && !pkg.exports[entry]) {
  const src = `./src/support/${name}/v${major}/index.ts`;
  const build = `./build/support/${name}/v${major}/index`;
  const entries = Object.entries(pkg.exports);
  const lastSupport = entries.map(([key]) => key).filter((key) => key.startsWith('./support/')).pop();
  const at = lastSupport ? entries.findIndex(([key]) => key === lastSupport) + 1 : entries.length;
  entries.splice(at, 0, [
    entry,
    {
      types: { 'expo-source': src, default: `${build}.d.ts` },
      'expo-source': src,
      default: `${build}.js`,
    },
  ]);
  pkg.exports = Object.fromEntries(entries);
  fs.writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`);
}

console.log(`Created src/support/${name}/v${major}/ and the ${entry} export. Still to do by hand:
  - ${packageName ? `add ${packageName} to peerDependencies and peerDependenciesMeta (optional)` : 'nothing to add to peerDependencies, this support loads no package'}
  - replace the demo store, tab, row and topic; add components/panel/ only if it gets a Panel
  - docs page, Supports page and reference entries, REFERENCE.md, README, notes/${name}.md and notes/supports.md
  - the example app, and a minor changeset
  - run check-types, lint and the tests`);
