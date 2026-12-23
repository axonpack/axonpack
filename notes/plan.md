# Plan

Free OSS foundation libraries for React Native / Expo. Priority order below is based on what's
already duplicated across our apps.

A package that exists keeps its own notes, so its entry here is one line and a link. A package that
does not exist yet keeps its intent bullets here until the day it does.

## @axonpack/lite-storage

_Planned — no package yet._

- local storage by sqlite database with in-memory caching
- one `AsyncStorage` interface, swappable sqlite/mmkv backends
- debounced + batched writes (single transaction)
- useCase namespacing; drop-in for common state-management persistence middleware
- enable WAL - write ahead log

```javascript
// 1. Enable Write-Ahead Logging (WAL) Mode
db.execSync("PRAGMA journal_mode = WAL;");

// 2. Set a Busy Timeout (Critical for concurrency)
db.execSync("PRAGMA busy_timeout = 5000;");
```

## @axonpack/expo-devtools

_Shipped._

On-device, prod-safe debug tools with no desktop app: network, console, storage, performance and
crash tabs behind a draggable dev button. Its notes, area by area:
[packages/@axonpack/expo-devtools/notes](../packages/@axonpack/expo-devtools/notes/README.md).

## @axonpack/react-pretty-print

_Shipped._

JSON tree, XML tree and syntax highlighter for React and React Native from one implementation — the
caller passes the container, text and pressable components in. Its notes, area by area:
[packages/@axonpack/react-pretty-print/notes](../packages/@axonpack/react-pretty-print/notes/README.md).

## @axonpack/react-native-devtools-tab

_Shipped._

A tab of your own in React Native DevTools, beside Console and Sources. The tab is a React component
that runs **in the app**, against a renderer that reports what it drew, so it reads the app's own
state with no bridge and no copy; the panel builds the real elements from the changes that arrive.
Its notes: [packages/@axonpack/react-native-devtools-tab/notes](../packages/@axonpack/react-native-devtools-tab/notes/README.md).

## @axonpack/in-app-updates

_Shipped._

Checks the App Store and Play Store for a newer version of the app and shows an update modal, with
soft and forced updates and skipping a version. Its docs:
[docs/content/docs/in-app-updates](../docs/content/docs/in-app-updates/index.mdx).

## @axonpack/preview

_Shipped._

Over-the-air PR previews for an Expo app: one JS bundle per task branch in your own bucket, switched
in the app without a native rebuild. Its docs: [docs/content/docs/preview](../docs/content/docs/preview/index.mdx).

## @axonpack/streaming-markdown

_Core built; streaming healing, code highlighting, tables and math planned._

Markdown for React Native and Expo, made for text that is still streaming in. Its docs:
[docs/content/docs/streaming-markdown](../docs/content/docs/streaming-markdown/index.mdx).

## @axonpack/expo-template

_Shipped for Expo SDK 58._

A starter app for `create-expo-app --template`: Expo Router, the devtools, in-app updates and previews
already wired, with the devtools off in release builds. One npm major per Expo SDK. Its docs:
[docs/content/docs/expo-template](../docs/content/docs/expo-template/index.mdx).

## @axonpack/api-kit

_Planned — no package yet._

- HTTP client factory with auth
- single-flight 401 refresh + retry
- token service (sync cache + debounced persist)

## @axonpack/i18n

_Planned — no package yet._

- type safety
- no complex config
- vscode extension
