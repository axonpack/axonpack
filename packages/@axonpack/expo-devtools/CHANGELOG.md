# @axonpack/expo-devtools

## 3.16.1

### Patch Changes

- ecc8ff9: - **Button position** — the floating button now starts a quarter of the way down the right edge, clear of a chat app's Send button.
  - **Metro warning** — a debug build warns once in the console when `metro.config.js` isn't wrapped with `withDevtools`.
  - **Setup docs** — the Metro step is now a required numbered step in the README and quick start, and the SQLite page says the tab needs `react-native-webview` and a native rebuild.

## 3.16.0

### Minor Changes

- cae013c: - `devtools` is cheaper for an agent to use. The defaults changed: `get` now prints one line of JSON (pass `--pretty` for the indented form), a network row in `get` shows its nearest 3 frames and leaves out `conditions` unless they differ from the defaults (pass `--full` for all of it), a list shows 20 rows instead of 50, and a reply stops at 8 KB (pass `--max-bytes` or `--full` to change that).
  - `devtools get <topic> --where <clause>` or `--grep <text>` prints the newest matching row, so finding a row and reading it is one call.
  - `devtools topics` lists only the topic, rows and actions; `--full` adds what a row is. `devtools --brief` prints a one-screen help.
  - `DEVTOOLS_APP` and `DEVTOOLS_DEVICE` pick the app for every call when several run.
  - A request's initiator no longer starts with the devtools' own capture frames in a bundled app.
- 63b8944: - Network: import `@axonpack/expo-devtools/boot` first in the entry file to record requests made while the app's modules load, before the provider renders. Development builds only. The provider then applies `network.redactHeaders` and `network.redact` to those rows, or drops them when `enabled` is false.
- b1f54ed: - Query: the tab now comes from a support, `@axonpack/expo-devtools/support/tanstack-query/v5`. Pass `TanstackQuerySupport.configure({ client })` in `supports`. It exports `useSupport()` and the `QueryClientLike` and `NamedQueryClient` types.
  - SQLite: the tab and its React Native DevTools panel now come from a support, `@axonpack/expo-devtools/support/sqlite/v3`, for `expo-sqlite` and `react-native-nitro-sqlite`. Pass `SQLiteSupport.configure({ databases, client, allowClear })` in `supports`. It exports `useSupport()` and the database types.
  - The `query` and `sqlite` config keys and the main entry's Query and SQLite types still work but are deprecated, and the next major removes them. A key adds its support for you, and a support of the same kind in `supports` wins.
  - Both tabs now sit with the other supports' tabs, before Crashes. The SQLite tab shows as soon as its support is in `supports`.
  - Files: **Open in SQLite tab** needs the SQLite support with a `client`.

### Patch Changes

- Updated dependencies [25783b7]
  - @axonpack/react-pretty-print@0.2.0

## 3.15.1

### Patch Changes

- e75a631: - Performance tab: on the iOS Simulator, which reports 0 bytes available, the Device memory meter now says `Free memory not reported on this device` instead of showing 0 B available and 100% used
- Updated dependencies [1da9e57]
  - @axonpack/preview@0.8.2

## 3.15.0

### Minor Changes

- c4be851: - Tap a label above the frame rate or CPU chart to hide its line, in the panel and the React Native DevTools tab. The last line showing stays, and the axis does not move
- 61ab85b: - The CPU plot has an Other threads line: Total less the JavaScript and UI threads, so native modules, rendering, garbage collection and networking show on their own. It can be hidden like the others, and takes the new `cpuOther` theme colour
- 1da050e: - The CPU plot is a stacked area chart: JavaScript at the bottom, UI thread on it, Other threads on top, with Total as the line along the top. Hiding a band from the legend stacks the rest on the one below it
- 9096081: - **Files previews**: a `.json` or `.xml` file shows as a tree you can fold, and code files (`.ts`, `.js`, `.css`, `.md`, `.sql` and more) are highlighted, in the app and in React Native DevTools. A file with no extension that holds a JSON object or array is a tree too
  - **Open in SQLite tab**: a database file in the Files tab opens in the SQLite tab with `sqlite.client`, for the rest of the session
  - **`sqlite.client` alone** is now enough for the SQLite tab to show once the Files tab opens a database, with nothing in `sqlite.databases`
- 2eae0ed: - **Files tab**: pass your `expo-file-system` module in `config.fileSystem.module` and the panel browses the document, cache and bundle folders, 50 entries a page
  - **Preview a file**: its path, size, type and last change, with an image drawn, text up to 256 KB shown, or the hex of the first 8 KB
  - **Share a file** through the share sheet on iOS, or on Android with `fileSystem.share`
  - **Delete a file or folder** after a confirm, only with `fileSystem.allowDelete`, and never in the bundle folder
  - **Redaction**: a file whose name `storage.redactKeys` matches is listed, but its contents are not shown or shared
  - **The same tab in React Native DevTools**, sharing the folder and page with the device
- 9b8e6cb: - **Open a SQLite database by name**: set `sqlite.client` to `expo-sqlite` or `NitroSQLite` and register `{ name }`, with an optional `path` for its folder. The tab opens it the first time you pick it and keeps the connection
  - **Per-database client**: an entry's own `client` wins over `sqlite.client`, and an entry with `db` is used as it is
  - **Open errors show in the tab**, like a query error, and Refresh tries again

### Patch Changes

- 2ad2ad3: - On Android the CPU plot's JavaScript and UI thread lines are read to the nanosecond instead of in 10 ms clock ticks. Needs a native rebuild
- 257ac38: - The CPU plot's axis tops out at the highest Total in view, rounded up to the next 10%, instead of a fixed 100%, so a quiet app's usage is readable
- 2c0afef: - The CPU plot's bands are filled more strongly, so each thread's share is easier to tell apart
- 313282a: - CPU readings are timed by a monotonic clock read in the same native call as the counters, so changing the phone's clock no longer skews them. Needs a native rebuild
- 16eacbb: - The CPU plot's Total line counts every thread in the app, native ones included, as a share of one core, like the JavaScript and UI thread lines. So it never reads below them. It can pass 100% when the app keeps more than one core busy, and the axis grows to fit
- 8ee33f5: - Built and tested on Expo SDK 58 (React Native 0.88, React 19.3). The peer ranges are unchanged, and older SDKs are no longer tested
  - Typechecks against React Native 0.88's stricter types
- 280062f: - The Network tab shows the body of `fetch(new Request(url, { body }))`, which it used to leave empty
- b68bf84: - `react-native-nitro-fetch` rows no longer land at the wrong time on iOS runtimes whose `performance.timeOrigin` is on another clock from `performance.now()`
- Updated dependencies [8ee33f5]
  - @axonpack/preview@0.8.1
  - @axonpack/react-native-devtools-tab@0.2.3

## 3.14.0

### Minor Changes

- 9f4775f: - **SQLite tab**: register your `expo-sqlite` or `react-native-nitro-sqlite` database in `config.sqlite.databases` and the panel lists its tables and columns
  - **Page through rows**, 50 at a time, with the table's row count
  - **Run a query**: type SQL and see the rows, or the error SQLite gave back, without anything throwing
  - **Tap a row** to see every value in full, with JSON drawn as a tree, and copy or share the row as JSON
  - **Redaction**: values named by `storage.redactKeys` show as `[redacted]`, by column name or by a key-value row's `key`
  - **Export** the open table as CSV or JSON through the share sheet
  - **Clear a table**, only after you set `sqlite.allowClear: true`, and always behind a confirm
  - **SQLite's own tables** (`sqlite_sequence` and the like) are hidden until you turn them on
  - **In React Native DevTools** too: the Axonpack tab has the same SQLite panel, sharing the open database, table, page and query with the device

## 3.13.0

### Minor Changes

- 05f4ad2: - `devtools query refetch|invalidate|reset|remove <id>` does what the Query tab's buttons do, in the query's own client. The id is the one `devtools query` lists: the hash, or `<client>/<hash>` with several clients. A bare hash works while only one client holds it
  - `--where` takes the place of the id and acts on every matching query, such as `devtools query remove --where client=auth`. Mutations are left alone. The reply names how many queries it acted on and lists their ids

## 3.12.0

### Minor Changes

- 85bdbf7: - `query.clients` takes several named TanStack Query clients, `{ name, client }` each. `query.client` still works
  - The Query tab shows a client dropdown when there is more than one client
  - `devtools query` has a `client` field (`--where client=<name>`), and ids are `<client>/<hash>` with several clients. `get` also accepts the bare hash when only one client holds it

## 3.11.1

### Patch Changes

- 3ea60da: - A request with a header set to `undefined` or `null` no longer crashes the app when the Network tab shows it. Such headers are left out of the recorded request and out of Copy as cURL, Copy as fetch and the code snippets

## 3.11.0

### Minor Changes

- c905f8f: - `devtools get <topic> <id> --pick <paths>` prints only those parts of a row, with dot and bracket paths such as `responseHeaders.content-type` or `items[0].id`. `--shape` prints each path's type and size with no values
  - `--max-chars <n>` cuts every string at `n` characters and says how much was left. `--max-bytes <n>` stops a reply at `n` bytes and ends it with a `# truncated:` line that says how to go on
  - `--grep <text> --context <n>` shows the field that matched and the text around the hit, not the whole row. `--exists` prints nothing and answers with exit code 0 or 1
  - `--fields`, `--where` and `--sort` take dot paths and `row-bytes`, a row's size in bytes, on every topic. The Use with AI agents page lists the cheapest order of calls
- 9e234b1: - The panel header no longer lists every tab in a row. It shows the open tab as a button, and tapping it opens a bubble with every tab in a grid, each with its badge. A red dot on the button means another tab has a badge
  - `logo` in the config puts your app's logo at the left of the header. Without it the header shows the axonpack logo
  - After you switch tools, a smaller button after the open tab shows the tab you came from. Tap it to go back. The header buttons scroll sideways when they don't fit
- d18e857: - **Preview panel for the desktop**: the preview support's panel in React Native DevTools now looks like the other panels and shows everything preview's own list shows. A status line for what runs now, with Show details, Back to default and Refresh. A table of previews with status, download progress and the main button, other builds and incompatible downloads with Delete all, and a filter. A dev servers table with Switch, and the hosts list with Add a host and remove. A side pane holds a row's details, Delete and the list's questions, and below 560px it takes the whole panel. Needs `@axonpack/preview` 0.8 or later; with an older one the panel says to update
- 034f5e6: - The preview support's default export is now `PreviewSupport`, and the docs use that name. The named export `PreviewV0Support` still works but is deprecated. The next major release removes it
  - **Deprecated**: `DevtoolsSupport` from `support/preview/v0`. Import it from `@axonpack/expo-devtools` instead
- 4bd2e4d: - **Redux is now a support**, `@axonpack/expo-devtools/support/redux/v5`. Pass `ReduxSupport.configure({ allow, deny, disabledByDefault })` in `supports` and import `devtoolsReduxEnhancer` from that entry. It adds `useSupport()`, `redux` in the `>` prompt (`state`, `actions`, `dispatch`), and a Redux panel in React Native DevTools that reads the same stores as the tab
  - **Deprecated**: `devtoolsReduxEnhancer` from the main entry, the `redux` config key and `devtools.reduxStore`. They still work and the next major release removes them. If you set both the key and the support, the support wins and the start logs that once
  - **Several Redux stores**: `devtoolsReduxEnhancer({ name })` keeps each store's actions and state apart. The tab and the panel get a store dropdown once there are two (the first store by default, **All stores** last with a warning since it can be slow), `redux` in the `>` prompt follows the picked store, and the `redux` topic gains a `store` column. Unnamed stores are `store`, `store 2`, and so on
  - **Every tab refreshes at most about 3 times a second** (Redux, Zustand, Network, Console, Navigation, AI usage, Performance), so a busy app no longer re-renders them on every change. Every change is still recorded. While paused they stop refreshing
- 2516921: - **Zustand tab**, from a new support, `@axonpack/expo-devtools/support/zustand/v5`. Pass `ZustandSupport.configure()` in `supports`. Wrap a store with `withDevtools(initializer, { name })`, or show one you can't wrap with `attachStore(store, { name })`. The tab shows each store's state and every change with a diff. You can set a value, search, pause and clear, on the device and in a Zustand panel in React Native DevTools
  - `name` is required, and a later store with the same name replaces the earlier one. `redact` changes what the tab sees. The support adds the `zustand` topic, `zustand` in the `>` prompt (`stores`, `state`, `set`) and `useSupport()`. You install no extra package
  - With two or more stores, a store dropdown in the tab and the panel shows one store's state and changes, the first by default. **All stores**, last and marked with a warning, shows them all at once

### Patch Changes

- 6db1e1b: - The Axonpack tab in React Native DevTools now shows a tab for each support's panel. Before, a support's tab was laid out but never shown, so its panel could not be opened there
- Updated dependencies [716667a]
- Updated dependencies [a1380a3]
  - @axonpack/react-native-devtools-tab@0.2.2
  - @axonpack/preview@0.8.0

## 3.10.0

### Minor Changes

- 4ba5832: - **Overrides in in-app browsers**: a block or a response override now also answers a page's `fetch` and `XMLHttpRequest` in a WebView set up with `useDevtoolsWebView`, without reaching the network. A rule you add or change reaches a page that is already open
  - **Query parameter order no longer matters**: an override for `?a=1&b=2` also answers `?b=2&a=1`. A missing, extra or different parameter still doesn't match
  - **`network.persist`**: keeps your overrides, blocks and network conditions across app launches in a storage adapter you pass, such as `asyncStorageAdapter`. Off by default, and each kept rule is marked Persisted in the Overrides list
  - **Saved rules apply from the first request**: with `network.persist`, requests at launch wait for the saved rules, in the app and in a wired-up WebView page, for 1.5 seconds at most
  - **Preserve log**: the Network tab's Preserve log button is back. With `network.persist` it keeps the newest 200 requests and sockets across launches, marked Previous launch. Without it the button is greyed out
  - **Resume a preview from the terminal**: `devtools preview download <id> --yes` also takes a `paused` preview and carries on its stopped download, and `delete` clears a paused one
  - **Help for every command**: `devtools help <command>` works like `devtools <command> --help`, the `preview` actions have their own help, and `devtools apps --help` explains how to pick one app, device or Metro port when several run, with the messages you get when the flags don't

### Patch Changes

- Updated dependencies [37a9fd0]
  - @axonpack/preview@0.5.0

## 3.9.2

### Patch Changes

- 08bee23: - **XHR overrides no longer crash the app**: a response override on a request made through `XMLHttpRequest` (axios included) threw "Cannot assign to property 'status' which has only a getter" when the real response arrived. The app now gets the overridden response

## 3.9.1

### Patch Changes

- a97223b: - **`devtools` finds Metro on any port**: without `--port`, the tool now also looks on `RCT_METRO_PORT` and every port a node process listens on, so an app on `expo start --port 9876` is found

## 3.9.0

### Minor Changes

- 335fef1: - **Supports**: optional integrations with other packages, each from its own entry point, `@axonpack/expo-devtools/support/<name>/v<major>`, and never the main entry. `<major>` is the major version of the package it supports, so a new major of that package gets a new entry. Turn one on with `supports: [Support.configure(config)]`. A default import, a namespace import and `import { configure }` all work, and each support exports its package's config types and `DevtoolsSupport`
  - **Every support has the same parts**: a tab in the panel and a panel in React Native DevTools, a topic in the `devtools` command line tool that `devtools topics` lists only while the support is in `supports`, names in the Console tab's `>` prompt where the support has them, and `useSupport()`, a hook with that name in every support that returns the package's state from the support's own store
  - **A missing package never crashes the app**: with a support used and its package not installed, or on another major, the start logs what to do with `console.error` and the support's tab shows the same message. Two versions of one support in `supports`: the first is used and the other is logged. Installed but not used, the package is never loaded
  - **Preview support**, the first: `import PreviewV0Support from "@axonpack/expo-devtools/support/preview/v0"`, for `@axonpack/preview` 0.x, mounts `@axonpack/preview`'s provider around your app and adds a Preview tab to the panel and to React Native DevTools. Its provider stays mounted with `enabled: false`, so a preview's start is still confirmed
  - **Switch previews from a terminal**: the preview support adds a `preview` topic, with what runs now, the dev servers and the previews for this build (`npx devtools preview --where kind=preview`), and the actions `switch <id> --yes` and `default --yes`, which restart the app on a preview, a dev server or the default bundle, and `download`, `update` and `delete <id> --yes`, the buttons of preview's list, refused where the list shows no such button. The `>` prompt gets `preview` with the same data and `preview.switch(id)`, `preview.default()`, `preview.download(id)`, `preview.update(id)` and `preview.delete(id)`, and `useSupport()` returns `{ status, previews, servers }`
- d3773a9: - **CLI tab**: the AI Usage tab is now called CLI, in the app and in React Native DevTools
  - **`devtools cli`**: the tab's topic is now `cli`, and its replies start `# CLI`. `devtools ai-usage` still works, but is deprecated
  - **`cli.disabledByDefault`**: opens the CLI tab paused. `aiUsage` still works, but is deprecated, and `cli` wins when both are set
- ee5c67f: - **`devtools context`**: a new topic that lists the names the Console tab's `>` prompt has, from `console.context` and each support, with their type, who exposed them and a short preview. It is off when `console.repl` is off. `devtools get context <name>` reads one, and takes a dot path such as `preview.status`
  - **`devtools context call <name> [args] --yes`**: calls a function the app or a support exposed, with the object before the last dot as `this`, and prints what it returned. The args are one word of JSON: an array is the list of arguments, any other value is the one argument. A promise is waited for like a request, and every call shows in the CLI tab. Nothing else can be called, and no code is evaluated
  - **`console.redactKeys` and `console.redact`**: hide `context` values from the CLI. A matching name, dot path segment or key at any depth shows as `[redacted]` in the list, `get context`, what `call` returns and the CLI tab, and `redact` changes anything else, including the message of a `call` that throws. The `>` prompt isn't redacted

### Patch Changes

- 83cb09a: - **Agent skill from axonpack/skills**: the README's install line now uses `npx skills add axonpack/skills`
- Updated dependencies [83cb09a]
- Updated dependencies [d16ce9d]
- Updated dependencies [7727fde]
- Updated dependencies [7c7dff2]
  - @axonpack/preview@0.2.0
  - @axonpack/react-native-devtools-tab@0.2.1
  - @axonpack/react-pretty-print@0.1.3

## 3.8.0

### Minor Changes

- 6827868: - **Read the devtools from a terminal**: you or an AI agent can run `npx devtools` (or `npx @axonpack/expo-devtools` in a monorepo) to list the running apps and read every tab: requests, console, performance, storage, query, navigation, Redux and crashes
  - **Find the rows you need**: search, filter by any field, pick a time window, sort, count and group with the same flags on every tab, and open one row whole
  - **Poll for what's new**: each list ends with a cursor that gets only the rows after it
  - **Your redaction holds**: every redaction setting applies, and auth headers and cookies are always hidden
  - **Mock or send a request**: you or an agent can give an exact URL a mock response or block it, and send or replay a request from inside the app (anything but GET, HEAD and OPTIONS needs `--yes`)
  - **Older React Native**: below 0.86 it asks through the open React Native DevTools window, so that window stays open
  - **AI Usage tab**: every query and action an agent made and the reply it got, in the app and in React Native DevTools. `aiUsage.disabledByDefault` opens it paused

### Patch Changes

- 1cf0fc0: - **Overrides with a 1xx status**: a fetch override set to a status from 100 to 199 now answers the app with that status
- Updated dependencies [93cd08c]
  - @axonpack/react-native-devtools-tab@0.2.0

## 3.7.0

### Minor Changes

- 7251fd0: - **`storage.redactKeys`**: list keys, as strings or regexes, and the Storage tab shows their values as `[redacted]`. The list, the detail sheet, copy, export and the DevTools tab never hold the real value
  - **`storage.redact(entry)`**: change a value before the tab shows it, or return `null` to hide the key. A hook that throws hides the key
  - **Redacted values stay as they are in your store**: you can't edit or delete them from the tab, and an import skips them

## 3.6.0

### Minor Changes

- 509b37f: - **Overrides in React Native DevTools**: the Network tab's toolbar has the same Overrides button, with a pane to edit, switch, remove or clear every rule
- 98ed305: - **Overrides panel**: the Network toolbar has an Overrides button that lists every override and block, to edit, switch, remove or clear them. The button is lit while any rule is on

### Patch Changes

- 992761a: - **Sheets clear the keyboard on Android**: a sheet's last row, like the override editor's Save, no longer sits partly under the keyboard
- 180e65e: - **Override from the detail sheet**: the request detail sheet's ⋮ menu has **Override response…**, like the row's
- acd1e34: - **Override editor scrolls**: Save and Remove stay in reach when the response body is long

## 3.5.0

### Minor Changes

- 571efac: - **CPU usage in the Performance tab**: the Memory card now plots how busy the app keeps the CPU, as Total, JavaScript and UI thread lines from 0 to 100%. Total is a share of all the phone's cores; each thread is a share of one core, so 100% means that thread never stopped. Needs a development build, and an existing one has to be rebuilt to pick it up. Expo Go shows it as unavailable
  - **Three new palette tokens**: `cpuApp`, `cpuJs` and `cpuUi` colour the CPU plot's lines. Every built-in theme sets them, and a custom theme inherits them from its base
- 5102d34: - **Navigation panel in React Native DevTools**: the Axonpack tab gets the Navigation tab, shown only when the app has a router
  - **Current route and navigator tree**: the route on screen with its path and params, and every container as one tree
  - **History as a table**: time, action, from, to, time on screen and where each move was dispatched from
  - **Open a move** to read its params, the state after it and the source around the line that dispatched it
  - **Search, pause and clear** the history, shared with the panel on the phone
  - **Move the app from DevTools**: Back, open a screen by name with params, open a deep link, or go to a past screen again
  - **Copy the history as Markdown** onto the computer's clipboard, or **download it as JSON**
- f7f9daa: - **Every storage key is listed, and a value is read only when you look at it**: opening a store lists all of its keys and reads none of their values. A value is read once its row is on screen, when you open the key, or when you export. A fast scroll reads nothing it passes. Until then the row shows a placeholder for type and size.
  - **Search on key names covers every key.** Value search, the type filter, size and type sorting and the totals cover the values read so far, and the summary says how many that is. Size and type sorts put unread rows last.
  - **Live MMKV changes follow the same rule**: a changed key is read again only if its value was already read or its row is on screen, and a new key joins the list unread.
  - **The React Native DevTools tab draws 50 rows at a time**, with a button for more, and reads the values of the rows it draws. With values still unread, the first click on Export reads them and the second downloads the file.
  - **Keys sort without regard to case**, with `A` before `a` when two keys differ only in case. The sort no longer goes through `localeCompare`, which held the JS thread for most of a second on a 10,000-key store on Android.
  - **`storage.maxKeys` is deprecated and ignored**, since nothing is capped any more. **`StorageAdapterState.truncated` is gone**, and keys not read yet have the new `'unread'` kind.
  - **No more debug logging**: opening a request in the Network tab no longer prints `DetailPanel` to the app's console on every render.
- b8a31de: - **Redux tab**: every action your store reduced, with its time and payload. Tap one to see the state after it and what it changed. Add `devtoolsReduxEnhancer()` to your store; it works with Redux Toolkit and plain `createStore`, and the package still does not depend on redux
  - **Dispatch from the panel**: type an action as JSON and send it to your store, or send a recorded one again
  - **`redux.allow` and `redux.deny`**: which action types are kept, by exact name or pattern. A noisy type can also be dropped from the panel while the app runs. `redux.disabledByDefault` opens the tab paused
- c3718f9: - The Storage tab shows MMKV writes as they happen, without pressing Refresh.
  - Storage adapters take an optional `subscribe`, so a store of your own can do the same.
- 630d05c: - **Query tab**: pass your TanStack Query v5 client as `query: { client }` and the panel lists every query and mutation as it changes, with its key, status, observers and last update. Open one to see its data or error. Refetch, invalidate, reset or remove a query, or hold it in loading or error to check how a screen handles it. Nothing new to install, and the tab stays hidden until a client is passed

### Patch Changes

- c1a6496: - **WebView sockets after a reload**: every WebSocket and EventSource a page opens gets its own row, across reloads, navigations and WebViews that share a name
  - **WebView page changes**: when a WebView reloads, navigates or unmounts, the old page's open sockets and streams show as closed and its pending requests as canceled
- Updated dependencies [c1a6496]
  - @axonpack/react-native-devtools-tab@0.1.4

## 3.4.1

### Patch Changes

- 7b21efb: - **Docs on axonpack.dev**: the README, reference and npm homepage link to the docs at axonpack.dev
- Updated dependencies [7b21efb]
- Updated dependencies [7b21efb]
  - @axonpack/react-native-devtools-tab@0.1.3
  - @axonpack/react-pretty-print@0.1.2

## 3.4.0

### Minor Changes

- 5c91184: - **Redact WebSocket rows**: `network.redact` now gets socket rows too, told apart by `kind`, to strip a token from the URL or drop the socket. `NetworkEntry` and `WebSocketLogEntry` are exported for typing it. Existing hooks start receiving socket rows. A hook that throws on one drops that socket, so check `entry.kind` before reading HTTP-only fields
  - **Empty breadcrumbs in DevTools**: a crash with no breadcrumbs now says they are on by default and shows how to turn them off

## 3.3.0

### Minor Changes

- 3b04c5d: - **Navigation tab**: every screen the app moved through, with when, from where, the params and how long it stayed on top
  - **Works with Expo Router and React Navigation**: Expo Router is found on its own, and so is a React Navigation container the provider sits inside
  - **`useDevtoolsNavigation(ref, name)`**: hands over a container mounted inside the provider, under a name
  - **Navigator tree**: every container drawn as one track, with a flow's own container under the screen that holds it
  - **Back from the panel**: a Back button on the screen you are on
  - **Open a screen**: pick a container, type a route with params from suggestions, or open a deep link
  - **Where a move came from**: the line in your code that dispatched it, with the source around it
  - **Search, pause and clear the history**, and filter it by container
  - **Copy the history as Markdown, or export it as JSON**
  - **`navigation.redact(move)`**: strip tokens from params before a move is stored, or return `null` to drop it
  - **Route on crash reports**: every report carries the screen it happened on, and screen changes join the breadcrumbs

## 3.2.0

### Minor Changes

- 8bf976d: - **Console in DevTools**: every log as the app writes it, with the app's levels, filters and search
  - **Run code from DevTools**: the Console prompt runs in the app, with suggestions as you type
  - **Crashes in DevTools**: every recorded crash with its stack, source, breadcrumbs and device details
  - **Crash reports on your computer**: copy one as Markdown or JSON, or download it as a file
  - **Open a crash from a log**: a crash in the Console panel opens its report in Crashes
  - **Storage in DevTools**: every key in every registered store, with search, type filters, sorting and grouping
  - **Edit storage like a table**: double-click a value, add keys in the empty row, and Sync writes them together
  - **Storage snapshots from the desktop**: export the keys on screen, or import a snapshot into a store
  - **Performance in DevTools**: frame rate, memory, startup, long tasks, interactions and user timing
  - **Debug in DevTools**: block or crash the JS or the main thread from the desktop
  - **Counts on the tabs**: errors on Console and unread reports on Crashes
  - **Settings shared with the app**: filters and choices made in the app or in DevTools show on both
- 81587e2: - **`network.redactHeaders`**: header names whose values are stored as `[redacted]`, matched without regard to case. The panel, copy, export, the DevTools tab and crash breadcrumbs never hold the real value, and a request replayed from the panel sends the placeholder. Listing `cookie` also redacts a page's `document.cookie`. Empty by default
  - **`network.redact(entry)`**: strip tokens from URLs, query strings or bodies before a request is stored, or return `null` to drop it. A hook that throws drops the request

### Patch Changes

- d08b361: - **Share on iOS**: a menu's Share response body opens the share sheet and it stays open
  - **Try in sandbox from a request row**: the row's menu opens the sandbox on that request
  - **Slimmer request rows**, in both sizes
  - **Bottom sheets** slide in once and stay put while you type, and can be dragged down to close
  - **The keyboard** no longer covers a sheet's content: the sheet grows to make room
  - **Taller sheets** use the panel's height when their content needs it
  - **Longer network history**: the Network tab keeps the 1,000 most recent requests
- Updated dependencies [8bf976d]
  - @axonpack/react-native-devtools-tab@0.1.2

## 3.1.0

### Minor Changes

- e34ba2a: - **An Axonpack tab in React Native DevTools**, beside Console and Sources, from the one line in `metro.config.js` you already had
  - **Nothing to set up on the device**: installing the package registers the tab, behind `__DEV__`
  - **Chrome's Network panel on the desktop**: the same requests, sockets, filters and settings as the app's Network tab, in a sortable, resizable table
  - **Request details**: headers, payload, preview, response, events, timing, cookies and initiator, with a hex dump for a binary body
  - **Overrides and blocking**: answer a request with your own status and body, or block its URL, from the request's menu
  - **A sandbox on the desktop**: edit any captured request, send it from the device and read the response side by side
  - **Code for any request**: cURL, HTTPie, fetch, axios, Node.js, Python, Swift, Kotlin and Go
  - **Copy and save to your computer**: copies land on the computer's clipboard, and a response body downloads as a file
  - **Network conditions from the desktop**: throttling, custom speeds and the user agent
  - **The app's theme in the tab**, with a theme picker, and a Reload chip that reloads the app
  - **Open DevTools from the app**: a debug build served by Metro shows a strip in the panel that opens React Native DevTools on the Axonpack tab
  - **Fetch/XHR** now keeps every request sent through `fetch` or `XMLHttpRequest`, whatever came back
  - Removed the `/axonpack-panel` route from the Metro wrap and `PANEL_ROUTE` from its exports. The page behind it was a mock-up and was never in the published files.

### Patch Changes

- Updated dependencies [99f49a5]
  - @axonpack/react-native-devtools-tab@0.1.1

## 3.0.0

### Major Changes

- 7f3287f: The whole list of what moved where is in
  [Upgrading](https://axonpack.github.io/docs/expo-devtools/upgrading).

  ## ⚠️ Breaking Changes
  - Setting the devtools up is now one provider around your app. `createDevtoolsClient`, `init()` and `<DevtoolsOverlay />` are gone, and there is no client to create or pass anywhere:

    ```tsx
    // before
    export const devtools = createDevtoolsClient({ defaultTheme: 'dark' });
    if (__DEV__) devtools.init();

    <>
      <YourApp />
      {__DEV__ && <DevtoolsOverlay />}
    </>;

    // after
    <DevtoolsProvider config={{ enabled: __DEV__, defaultTheme: 'dark' }}>
      <YourApp />
    </DevtoolsProvider>;
    ```

  - **`enabled` is back, and it is the only gate.** With it off the provider patches nothing, records nothing and draws no button, so the mount can stay in a release build unguarded. It is read on the first render, so it cannot be changed later in the session.

  - **An in-app browser takes one hook.** `useDevtoolsWebView` returns every prop the `<WebView>` needs, in place of the four client helpers:

    ```tsx
    // before
    <WebView
      ref={devtools.getWebViewRef('checkout')}
      userAgent={devtools.getWebViewUserAgent()}
      injectedJavaScriptBeforeContentLoaded={devtools.getWebViewInjectedJavaScriptBeforeContentLoaded(
        'checkout'
      )}
      onShouldStartLoadWithRequest={devtools.shouldAllowWebViewRequest}
      onMessage={devtools.handleWebViewMessage}
    />;

    // after
    const devtoolsWebView = useDevtoolsWebView('checkout');
    <WebView {...devtoolsWebView} />;
    ```

  - **`webviewSources` is gone.** A browser view's name is whatever you hand the hook, and it is only the label its rows carry. Drop the option; nothing needs declaring up front.

  - **`mark`, `measure`, `clearMarks`, `clearMeasures`, `setCrashContext` and the stores** now come from the exported `devtools` object: `import { devtools } from '@axonpack/expo-devtools'`.

  ## ✨ Features
  - **Open the panel from your own code.** `useDevtoolsPanel()` gives you `show`, `hide`, `toggle`, whether it is open, and whether the devtools are running at all.
  - **Hide the floating button.** `showFloatingButton={false}` leaves the panel working and takes the button off your screens.
  - **Everything is patched before your first screen mounts,** including whatever it requests as it appears.

## 2.5.4

### Patch Changes

- - **Badges, cards and progress tracks sit above the panel** rather than looking punched into it, on Dracula, Monokai and One Dark
  - **A theme whose header is a different shade from its panel keeps readable tabs** — the labels take their colour from the header now, worked out from it when your theme doesn't say
  - **A custom theme can set `surface`** for anything raised inside a tab, and `toolbarText` / `toolbarTextActive` for the header's own labels

## 2.5.3

### Patch Changes

- - **The status bar follows the theme you picked** — light icons on a dark theme, dark ones on a light theme, and your app's own back when the panel closes
  - **The strip above the toolbar is gone** — the header now paints the area behind the status bar, in every theme
  - **A custom theme can declare its own `statusBarStyle`**, or leave it out and have it read off the theme's colours
  - **`<DevtoolsOverlay statusBar="app" />`** leaves the status bar alone, for an app that manages it itself
  - **Tapping a WebSocket row opens it** — the panel used to close itself as it appeared

## 2.5.2

### Patch Changes

- 5489081: - **Your own crash reporter sees JavaScript errors again** — Sentry, Crashlytics or anything else installed alongside now receives every error this catches, fatal ones included
  - **A fatal error ends the app**, as it did before these tools were added, and is reported at the next launch
  - **React Native's red box is back for fatal errors** in development
  - **Unhandled rejections show in the red box too**, rather than only in the Console tab

## 2.5.1

### Patch Changes

- 4d9c674: - **`defaultTheme` only accepts a theme you have** — a built-in palette or one of your own from `themes`; anything else is a type error before the app runs
  - **Every option explains itself in your editor** — hover any field of `createDevtoolsClient` for what it does and what it defaults to
  - **The same for what the tools hand back** — crash records, request and console entries, storage adapters and performance samples all document their fields
  - **Custom theme colours are named on hover**, so you can see what each one paints before you override it

## 2.5.0

### Minor Changes

- 3922335: - **`expo-clipboard` is now a peer dependency**, so it resolves to the version your own Expo SDK ships. As a direct dependency it was pinned to `~57.0.1`, which tied this package to SDK 57 — that was the only thing that did
  - **Install it alongside the others**: `npx expo install @axonpack/expo-devtools react-native-safe-area-context react-native-webview expo-clipboard`
  - **The package now ships its `CHANGELOG.md`**, so you can read what changed without leaving `node_modules`

## 2.4.1

### Patch Changes

- f8adf85: - **Add a key** to a store from the Storage tab — you pick the name, the type and the value, and a key that already exists is refused
  - **Import a snapshot** back into a store: paste the file and see what it would add, overwrite, skip or leave alone before anything is written
  - **Exported snapshots carry a version**, so the tab knows whether it can read one back
  - **Blacklist keys per store** with a pattern or a function — a match is never listed, never read and never written
  - **Declare which types a store accepts**, so the Add-key sheet only offers what that store can keep
  - **A store's fixed key list can now be a function**, re-read on every refresh

## 2.4.0

### Minor Changes

- 038b71d: - New **Crashes** tab: every crash the app has hit, with the unread count on the tab itself
  - **Crash report sheet** opens the moment a crash is caught, with the message, stack, component stack, breadcrumbs, device details and the raw record
  - **Stack frames name your files** — in development the stack is symbolicated against the dev server, so a frame reads `CrashDemo.tsx:79:25` instead of `index.bundle:104857:23`, with the failing source line and a caret under the exact column — for a render error, both the throwing line and the element that rendered it — and library frames folded behind **See N more frames**
  - **Copy and share** any report as Markdown or JSON, straight to the share sheet
  - **Crashes that end the app** are saved to the device and reported the next time it opens
  - **Catches four kinds of crash**: fatal and non-fatal JavaScript errors, unhandled promise rejections, React render errors, and uncaught native exceptions on iOS and Android
  - **Unhandled promise rejections are now caught in release builds**, which React Native only reports during development
  - New **`DevtoolsErrorBoundary`** shows a Try again screen where a render error used to leave a blank one, and records which component threw
  - **Keep crash reporting on in production** with `crash.enableWhileDevtoolsDisabled` — it works whether or not you start the devtools, and the panel, the console prompt and request logging all stay off
  - **Only crashes that actually close the app are reported when the devtools are not started** — JavaScript errors the app recovered from stay a development concern
  - **Turn off React Native's red box** with `crash.disableDefaultLogBox`, so a JavaScript error is reported in one place
  - **The floating devtools button now hides itself** unless the tools were started, so leaving it mounted in a release build shows nothing
  - **A plain crash notice outside development** — what broke, when, and a Share report button — rather than the developer sheet with its tabs and stack traces
  - **Tap an error in the Console tab** to read its full crash report without leaving the tab
  - **Breadcrumbs** replay the console and network activity leading up to a crash
  - **`redact`** rewrites or drops a report before it is stored, saved or handed to `onCrash`
  - **`setCrashContext`** attaches your own details — user, screen, feature flags — to every report
- 038b71d: - New **Debug** tab for the tools that break the app on purpose — blocking a thread, and crashing one
  - **The Limiter has moved** off the Performance tab into Debug; every other Performance section reports something that happened, while this one causes it

## 2.3.0

### Minor Changes

- 1f5e7d8: - New **Storage** tab: every key in every store you register, with its value, type and byte size, plus the store's total size and largest key
  - Register the stores you already use — `asyncStorageAdapter`, `mmkvAdapter`, `secureStoreAdapter`, or `defineStorageAdapter` for anything else — through `createDevtoolsClient({ storage: { adapters } })`. This package still depends on no storage library
  - Search keys, values or both, with match case / whole word / regex, filter by value type, sort by key, size or type, and group by the `auth:token` / `cache/user/1` prefixes your keys already use
  - Inspect a value in the same expandable JSON tree the Network and Console tabs use, or read the raw characters exactly as stored
  - Edit one value or delete one key, with a confirmation on delete. A value is written back through the type it was read as, so a number stays a number. There is no store-wide clear anywhere in the tab
  - Honest about what a store can't do: SecureStore's keys can't be listed so you name them, reads stop at `storage.maxKeys` (1,000) and say how many they skipped, and binary values are shown but not editable
  - Export the filtered keys of a store as JSON through the share sheet

## 2.2.0

### Minor Changes

- f8f2fa0: - Search the Payload, Preview and Response tabs of a request, with every match highlighted in place — in the JSON tree, in syntax-coloured code, and in the raw body
  - Searching a JSON tree opens the branches holding a match and collapses the rest, so a hit is never buried in a closed node
  - Match case, whole word and regex switches on every search box, in the Network filter, the Console filter and the request detail panel
  - Highlighted matches in the request list and in console output
  - Filter requests by status — 2xx / 3xx / 4xx / 5xx / Failed / Pending, offering only the ones actually captured
  - Invert now flips the whole Network filter rather than only the search text, and a new Clear resets every filter at once
  - New `matchHighlight` palette token, set on all seven built-in themes, for the search highlight background
  - Fixed the Preview tab rendering unsyntax-highlighted bodies in near-black, unreadable on every dark theme

## 2.1.1

### Patch Changes

- 92a7884: ## 📝 Documentation

  - The README now gathers Network, Console and Performance under one Features section.
  - Every Performance section has its own screenshot.
  - The theme picker and a request's payload view are now pictured.
  - The reference page now warns that starting the tools and mounting the panel are separate guards, and a release build needs both.

## 2.1.0

### Minor Changes

- 20e0134: ## ✨ Features

  - The Performance tab is now split into sections you pick from the toolbar — Statistics, User timing, Interactions, Long tasks and Limiter — instead of everything sharing one long screen.
  - Only the section you are looking at is drawn, so the tab is lighter on older phones and the graphs no longer redraw while you read a list.
  - The Limiter, for freezing the app on purpose, is now one of those sections rather than a panel that opened over everything else.
  - Every list tells you when recording is off, and offers to start it, instead of looking empty.
  - Long tasks now lists the freezes worth acting on: anything over 150 milliseconds, rather than 50. You can still ask for the shorter ones.

  ## 📝 Documentation
  - A new reference page explains every tab, section, button and field in the panel, alongside the full list of settings.
  - Setting the tools up in an app that uses Expo Router is now written up, with where to start them and where to put the button.
  - Three settings were documented under the wrong name or the wrong default. The page now matches what the code actually does.

## 2.0.0

### Major Changes

- d21c34c: ## ✨ Features

  - **Performance** — a new tab showing what your app is doing to the device, with no desktop profiler and no cable.
  - Watch the JavaScript memory climb while you use the app, on a live graph.
  - See the frame rate, so you can tell a slow screen from a slow network.
  - See how long your app took to start, broken into its stages.
  - **Long tasks** — a list of every moment the app froze for long enough to notice, with when it happened and for how long.
  - **Interactions** — taps that took too long to respond, with the time your own code was responsible for shown separately.
  - The panel header now shows your app's own name and icon instead of the devtools' own, so it looks like part of your app.
  - Any tab can start switched off, for when you only want one of them recording.

  ## 🐛 Bug Fixes
  - Requests no longer raise an error and go missing from the log when the response comes back as a file, an image, or anything else that isn't plain text. In some apps this affected every request the app made.

  ## ⚠️ Breaking Changes
  - The list of in-app browser views to capture is now given at the top level, as `webviewSources`, instead of inside `network`. It covers both the network and console tabs, so it no longer belongs to either one. Move it up a level:

    ```ts
    // before
    createDevtoolsClient({ network: { webviewSources: ['my-webview'] } });

    // after
    createDevtoolsClient({ webviewSources: ['my-webview'] });
    ```

    Left inside `network` it is silently ignored, and nothing from that browser view is captured.

  - The `enabled` option is gone. Guard the `.init()` call instead — until it runs, nothing is recorded:

    ```ts
    if (__DEV__) devtools.init();
    ```

### Minor Changes

- f837bdc: ## ✨ Features

  - The devtools panel now opens on whichever tab you had open last, instead of going back to Network every time.

### Patch Changes

- ed00598: ## 🐛 Bug Fixes

  - Requests no longer raise an error and go missing from the network log when their response comes back as a file, an image, or anything else that isn't plain text. In some apps this affected every request the app made.
  - Those responses now show a short summary with their type and size, instead of appearing empty.
  - A page open in an in-app browser is no longer disturbed when it loads that kind of response.

## 1.1.1

### Patch Changes

- ## 📝 Documentation
  - The package page now shows what the tools actually look like, with screenshots of the request list, the console, and the expression prompt.
  - Rewritten as a walkthrough of what you can do — find one request among hundreds, try a slow connection, resend a request with different details, read your logs and run an expression — rather than a list of settings.

## 1.1.0

### Minor Changes

- ea2f7c7: ## ✨ Features

  - **Console** — a new tab in the devtools panel showing everything your app logs, without a desktop debugger attached.
  - Warnings and errors are coloured and counted, so problems stand out while you scroll.
  - Objects and arrays can be opened up and explored, instead of appearing as `[object Object]`.
  - Errors show their full stack when you tap them.
  - The same message logged over and over collapses into one line with a count, so a chatty screen doesn't bury everything else.
  - **Run an expression** — type JavaScript at the prompt and see the result straight away, with name suggestions as you type.
  - Tap a command you ran earlier to load it back into the prompt and send it again.
  - Anything logged inside an in-app browser page is captured too, labelled so you can tell it apart from your app's own output.
  - Filter by level or by where a message came from, or search the text of every message.
  - The list follows new output as it arrives, and holds still when you scroll back to read something, with a button to jump to the newest again.
  - Copy any line with one tap.
  - Nothing is captured until you turn devtools on, the same as the network inspector, and the expression prompt stays out of production builds unless you ask for it.

### Patch Changes

- f331f08: ## ✨ Features

  - **Network throttling** — try your app on a slow connection without leaving your desk. Pick Slow 3G, Fast 3G, Fast 4G or Offline, or set your own speed and delay.
  - Throttling applies to your app's own requests and to requests made inside an in-app browser view.
  - **User agent** — pretend to be an iPhone, an Android phone, a desktop browser or Googlebot, or type your own.
  - Both settings take effect straight away, with no need to restart the app.
  - Every captured request now shows the connection settings it actually ran under, so requests recorded before and after a change stay easy to tell apart.
  - The sandbox has its own connection settings section, so you can slow a request down while trying it out.
  - The devtools panel and its pop-up sheets now carry the axonpack logo.

  ## 🐛 Bug Fixes
  - Requests an in-app browser page makes while it is still loading are now captured. Previously they were missed entirely.
  - Requests still in flight now stand out as an amber "PENDING" instead of blending into the rest of the row.
  - Request rows show a proper icon for each kind of response, instead of the words "HTTP", "CSS" and "JS".
  - JSON responses now have their own orange marker.

  ## ⚠️ Breaking Changes
  - If you capture requests from an in-app browser view, rename `getWebViewInjectedScript` to `getWebViewInjectedJavaScriptBeforeContentLoaded` and pass it to the `injectedJavaScriptBeforeContentLoaded` prop instead of `injectedJavaScript`. The new prop runs earlier, which is what lets requests made during page load be captured.

## 1.0.1

### Patch Changes

- ## 🐛 Bug Fixes
  - Fixed links on the npm package page that pointed to the project's old GitHub location.

## 1.0.0

### Major Changes

- b1abc8e: ## ✨ Features

  First release of `@axonpack/expo-devtools` — an on-device network inspector for React Native and Expo apps.

  - A draggable button opens a full network inspector right inside your app, no desktop tool needed.
  - Nothing is captured until you turn it on, so it's safe to leave in a production build.
  - Requests made with `fetch`, `XMLHttpRequest`, and popular HTTP client libraries (like axios) are captured automatically.
  - Requests made inside an in-app browser view can be captured too, once you opt a screen into it.
  - Search and filter requests by method, type, or source, and reverse the sort order.
  - A tap-to-filter activity graph shows your request traffic over time, with time labels.
  - Tap any request to see its headers, a pretty-printed preview, the raw response, and timing details.
  - Image, HTML, and SVG responses show up as an actual preview, not just raw text.
  - Failed requests (4xx/5xx) are clearly marked in red so they stand out from successful ones.
  - Copy any header value, the full request URL, or a ready-to-paste cURL command with one tap.
  - A built-in sandbox lets you edit and resend any captured request — method, URL, headers, query params, or body — and see the response live.
  - Export your current, filtered request log to share it with someone else.
  - Request and response bodies are always shown in full, never cut off.
