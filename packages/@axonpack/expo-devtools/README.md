<div align="center">

<img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/expo-devtools/docs/logo.png" width="88" alt="Axonpack" />

# @axonpack/expo-devtools

**Browser-style devtools that live inside your React Native or Expo app.**

Tap a floating button for fourteen tabs on the device itself: **Network** (every request, resendable,
with throttling), **Console** (every log, plus a prompt that answers), **Performance** (frame rate,
memory, the moments the app froze), **Storage** (every key you've saved), **Files** (the app's folders), **Navigation**,
**Preview**, **Redux**, **Zustand**, **Query** and **SQLite** (the tables of your databases) (these five from supports), **Crashes**, **CLI** and **Debug**. No desktop
debugger, no cable, and nothing captured unless you switch it on.

**[Documentation](https://axonpack.dev/docs/expo-devtools)** · [Quick start](https://axonpack.dev/docs/expo-devtools/quick-start) · [Reference](https://axonpack.dev/docs/expo-devtools/reference) · [Upgrading](https://axonpack.dev/docs/expo-devtools/upgrading) · [Changelog](https://axonpack.dev/docs/expo-devtools/changelog)

[![npm version](https://img.shields.io/npm/v/@axonpack/expo-devtools.svg)](https://www.npmjs.com/package/@axonpack/expo-devtools)
[![npm downloads](https://img.shields.io/npm/dm/@axonpack/expo-devtools.svg)](https://www.npmjs.com/package/@axonpack/expo-devtools)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/axonpack/axonpack/blob/main/LICENSE)

<table>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/expo-devtools/docs/screenshots/network-log.png" width="260" alt="Network tab listing captured requests" /></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/expo-devtools/docs/screenshots/console-log.png" width="260" alt="Console tab listing captured logs" /></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/expo-devtools/docs/screenshots/perf-statistics.png" width="260" alt="Performance tab showing frame rate and memory charts" /></td>
  </tr>
  <tr>
    <td>Every request as it happens, in-app browser traffic included.</td>
    <td>Every log, with objects you can open up and explore.</td>
    <td>Frame rate, memory and startup, measured on the device.</td>
  </tr>
</table>

</div>

## Installation

```sh
npx expo install @axonpack/expo-devtools react-native-safe-area-context react-native-webview expo-clipboard
```

Those three are peer dependencies, so each resolves to the version your Expo SDK ships. The package
is built and tested on Expo SDK 58 (React Native 0.88, React 19.3); older SDKs aren't tested.

## Setup

Two steps: wrap your app once at the root, then wrap the Metro config. No config plugin, no
`app.json` changes, no native code to write.

### 1. Wrap your app

```tsx
import { DevtoolsProvider } from '@axonpack/expo-devtools';

export default function App() {
  return (
    <DevtoolsProvider config={{ enabled: __DEV__ }}>
      <YourApp />
    </DevtoolsProvider>
  );
}
```

`enabled` is the only gate. With it off nothing is patched, nothing is recorded and no button is
drawn, so the mount is safe to leave in a release build.

### 2. Wrap the Metro config

Required for the Axonpack tab in React Native DevTools, which has the same tabs on your computer
(the supports' Preview, Redux and Zustand included). Add one line to `metro.config.js` and restart
Metro. Without it the in-app panel still works, and a debug build warns once in the console that
the line is missing:

```js
const { getDefaultConfig } = require('expo/metro-config');
const { withDevtools } = require('@axonpack/expo-devtools/metro');

module.exports = withDevtools(getDefaultConfig(__dirname));
```

To also record requests made while your modules load, before the provider renders, make this the first
import of your entry file: `import '@axonpack/expo-devtools/boot';`. It does nothing outside `__DEV__`.

Two things need a little more than that: an in-app browser takes the `useDevtoolsWebView` hook, and
the Storage tab shows nothing until you register your stores in `config.storage.adapters`, because
this package depends on no storage library and cannot discover one. Files appears once you pass
`expo-file-system` to `config.fileSystem.module`.

Supports connect the devtools to other packages. Each has its own entry point,
`@axonpack/expo-devtools/support/<name>/v<major>`, never the main entry. Once you pass one in
`supports`, it adds a tab, a topic in the `devtools` command line tool, and a `useSupport()` hook
that returns the package's state. `<major>` is the major version of the package it supports. There
are five supports. Preview is for [`@axonpack/preview`](https://axonpack.dev/docs/preview) 0.x.
Redux (`support/redux/v5`), Zustand (`support/zustand/v5`), TanStack Query
(`support/tanstack-query/v5`) and SQLite (`support/sqlite/v3`, for `expo-sqlite` and
`react-native-nitro-sqlite`) load no package, so you install nothing extra for them:

```tsx
import PreviewSupport from '@axonpack/expo-devtools/support/preview/v0';
import ReduxSupport from '@axonpack/expo-devtools/support/redux/v5';
import ZustandSupport from '@axonpack/expo-devtools/support/zustand/v5';
import TanstackQuerySupport from '@axonpack/expo-devtools/support/tanstack-query/v5';
import SQLiteSupport from '@axonpack/expo-devtools/support/sqlite/v3';

const supports = [
  PreviewSupport.configure(previewConfig),
  ReduxSupport.configure({ deny: ['timer/tick'] }),
  ZustandSupport.configure(),
  TanstackQuerySupport.configure({ client: queryClient }),
  SQLiteSupport.configure({ databases: [{ name: 'app.db', db }] }),
];

<DevtoolsProvider config={{ enabled: __DEV__, supports }}>
```

Redux's store enhancer and Zustand's `withDevtools` come from the same entries. The main entry's
`devtoolsReduxEnhancer` and the `redux`, `query` and `sqlite` config keys still work, but they are
deprecated. Use the Redux, Query and SQLite supports instead.

If a support's package isn't installed, or is on another major, the support logs what to do and
shows the same text in its tab. It never crashes the app. See [Supports](https://axonpack.dev/docs/expo-devtools/supports).

## For AI agents

An AI agent, or you, can read what the devtools recorded from a terminal: requests with their bodies,
logs, crashes, stored values and every other tab, filtered down to the rows it needs. It can also mock
or block a URL, send a request from inside the app, call a function you handed to the Console tab's
`>` prompt in `console.context`, and, with the preview support, switch, download, update or delete a
preview.

```sh
npx devtools network --where state=error --since 10m
npx devtools context call store.dispatch '{"type":"cart/clear"}' --yes
```

It works with any package manager, needs Node 22 or newer and `expo start`, and keeps every redaction
you configured, `console.redactKeys` and `console.redact` for what it reads through `context` included. `devtools query refetch|invalidate|reset|remove` acts on TanStack Query queries. The CLI tab lists each query and action, and the reply it got.
An agent should narrow before it reads: `--count`, `--fields` and `--limit` on a list, then
`get <id> --shape` and `--pick` for one part of a row. A list shows 20 rows, `get` prints one line, a
reply stops at 8 KB, and `devtools --brief` is a one-screen help. [Narrow before you read](https://axonpack.dev/docs/expo-devtools/ai-agents#narrow-before-you-read)
has the order.
[Use with AI agents](https://axonpack.dev/docs/expo-devtools/ai-agents) has every command, and a
snippet to paste into your `AGENTS.md` or `CLAUDE.md`. The `axonpack`
[agent skill](https://axonpack.dev/docs/agent-skills) has your agent learn the whole tool from the docs:
`npx skills add axonpack/skills`.

## Documentation

Everything else is on the docs site.

| Page                                                                                   | What is on it                                                          |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [Quick start](https://axonpack.dev/docs/expo-devtools/quick-start)                     | Setup for Expo Router or your own entry point, and the launcher button |
| [Guides](https://axonpack.dev/docs/expo-devtools)                                      | One page per tab, each ending in what it cannot measure and why        |
| [Use with AI agents](https://axonpack.dev/docs/expo-devtools/ai-agents)                | Reading the devtools from a terminal, and a snippet for your agent     |
| [In-app browsers](https://axonpack.dev/docs/expo-devtools/in-app-browsers)             | Capturing a `<WebView />`'s requests and logs                          |
| [React Native DevTools](https://axonpack.dev/docs/expo-devtools/react-native-devtools) | The Network tab on your computer, with the sandbox and code snippets   |
| [Leaving it in production](https://axonpack.dev/docs/expo-devtools/production)         | What `enabled: false` does, and what still runs                        |
| [Reference](https://axonpack.dev/docs/expo-devtools/reference)                         | Every control, every config option, every exported type                |
| [Upgrading](https://axonpack.dev/docs/expo-devtools/upgrading)                         | Moving to the Redux, Query and SQLite supports, and what moved in 3.0  |
| [Changelog](https://axonpack.dev/docs/expo-devtools/changelog)                         | Every published release, also in [`CHANGELOG.md`](./CHANGELOG.md)      |

The same reference ships inside this package as [`REFERENCE.md`](./REFERENCE.md), for reading offline.

## Example app

`example/` is a runnable Expo app with one screen per tab, each a wall of buttons that produces real
traffic, logs, stalls and crashes to look at. It doubles as a worked configuration: a custom theme, a
REPL context, all four storage adapters against real AsyncStorage, MMKV, SecureStore and an
in-memory `Map`, `@axonpack/preview` set up through its support, a Redux store, and two Zustand
stores, one wrapped in `withDevtools` and one shown with `attachStore`.

```sh
cd example
bun run start   # Expo Go / dev client
bun run ios     # or: bun run android (full native build)
```

## What's built, and what isn't

See [the feature list](https://github.com/axonpack/axonpack/blob/main/packages/@axonpack/expo-devtools/notes/README.md) for what's built, what the platform genuinely can't do (and why this
doesn't fake it), and what's still on the table.
