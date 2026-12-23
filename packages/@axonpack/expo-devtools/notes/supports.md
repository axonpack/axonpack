# Supports

Optional integrations with other packages. Each one has its own entry point,
`@axonpack/expo-devtools/support/<name>/v<major>`, and once the app passes it in `supports` it adds a
tab, a DevTools panel, a `devtools` command line topic, optional names in the `>` prompt, and a
`useSupport()` hook over a store of its own. The first is preview, `support/preview/v0`, for
`@axonpack/preview` 0.x. The second is Redux, `support/redux/v5`, moved out of the main entry
(see [redux.md](./redux.md)). The third is Zustand, `support/zustand/v5` (see
[zustand.md](./zustand.md)). TanStack Query, `support/tanstack-query/v5`, and SQLite,
`support/sqlite/v3`, moved out of the main entry the way Redux did (see [query.md](./query.md) and
[database.md](./database.md)).

## Features

- [x] `config.supports`, a generic contract with no package names in the main entry
- [x] One entry point per support and supported major, `src/support/<name>/v<major>/`, published as
      `./support/<name>/v<major>`, with no unversioned entry
- [x] Another major of the package installed is reported like a missing one, naming the entry to use
- [x] Two supports of one id in `supports`: the first is used, the other logged
- [x] A default import, a namespace import and named imports all work, and the package's config types
      are named exports
- [x] Each default export (`PreviewSupport`, `ReduxSupport`, `ZustandSupport`) is checked with
      `satisfies DevtoolsSupportModule`, so it has `configure` and `useSupport` and keeps its own extras
- [x] Preview's old `PreviewV0Support` name and its `DevtoolsSupport` re-export stay, deprecated
- [x] Types live in `types/` (`core/types/devtools-support.type.ts`, and each support's own
      `types/`), never in a store or `configure` file
- [x] `internal/module_scripts/new-support.js` scaffolds a support in this layout
- [x] A support's package stays a separate, optional install: an app that doesn't use the support
      doesn't need it
- [x] A missing package is logged with `console.error` and shown in the support's tab, with no throw
- [x] A support's provider goes around the app with the devtools off too
- [x] A support's tab in the panel and its panel in React Native DevTools, before Crashes
- [x] Preview: its provider, its list as the Preview tab in the panel's theme, and a desktop panel in
      React Native DevTools (now and servers beside the previews, a pane with the row's buttons)
- [x] Redux and Zustand: a desktop panel in React Native DevTools (list left, pane right) over the
      same stores as their tabs
- [x] Every support keeps its data in an AxonStore of its own, filled inside its provider, and its
      entry exports `useSupport()` over it
- [x] A support's command line topic, listed only while it is in `supports`; an `off` topic with the
      error when it can't run. Its actions go through `act()`, so the CLI tab logs them
- [x] A support's names in the `>` prompt, under the app's own `console.context`
- [x] Preview: its store (`status`, `previews`, `servers`) fed from `usePreviewStatus()`,
      `usePreview()` and the dev server list, and `useSupport()`
- [x] Preview: the `preview` topic (what runs now, the dev servers, the previews), refreshed on each
      new query, with `switch <id> --yes` and `default --yes`
- [x] Preview: `preview` in the `>` prompt, with the data and the same actions
- [x] Preview: `download`, `update` and `delete <id> --yes`, the list's buttons, through the same
      preview functions, refused where the list shows no such button, and in the prompt's `preview`
- [x] A support's names in the `>` prompt are reachable from the command line through the `context`
      topic, with the support's id as their `source`
- [x] Redux: the tab, the `redux` topic and `redux` in the `>` prompt as a support that loads no
      package, with the old main-entry setup kept as a deprecated bridge
- [x] Zustand: the tab, the `zustand` topic and `zustand` in the `>` prompt as a support that loads
      no package
- [x] Query and SQLite: their tabs, the `query` topic and SQLite's DevTools panel as supports that
      load no package, with the old `query` and `sqlite` keys kept as deprecated bridges
- [x] `openDatabaseFile` on a support, which the Files tab's **Open in SQLite tab** calls, so Files
      imports no support
- [ ] Preview: the config plugin added for the app

## How it works

The main package knows no support by name. `config.supports` takes entries of one small shape,
`DevtoolsSupport` (`core/types/devtools-support.type.ts`): an id, a title, an icon, and optionally a
`Provider` around the app, a `Tab` for the panel, a `Panel` for React Native DevTools, a `topic` for
the command line tool, a `context` for the `>` prompt and an `error`.
The start stores them once, before the `enabled` gate, and the provider wraps the app in each
`Provider` with the devtools on or off. The tab bar and the DevTools tab add one tab per support,
before Crashes. A DevTools tab is a React root of its own, so the devtools wrap a support's `Panel`
in its `Provider` again there. With the devtools on, the start logs each `error` with
`console.error` after the console patch, so it reaches the Metro terminal, LogBox and the Console
tab, and the tab and panel show the error in bold in place of their content.

The agent (`agent/services/install-agent.service.ts`) answers over the feature topics plus one per
support, read from the supports store on each call, so `devtools topics` lists a support's topic only
while it is configured, and its actions go through `act()` like any other, which logs them in the CLI
tab. A support with an `error` has no topic of its own; the agent lists one of its `id` that is off,
with the error as the reason, so a query says what to install. The start hands each support's
`context` to `configureRepl` with the app's own `console.context`, which wins a clash, and the
prompt and the `context` topic both read the list it keeps, with who exposed each name.

Each support keeps its data in an AxonStore (`createAxonStore`) in its own folder, filled inside its
`Provider` from the package's own state, so the topic and the prompt read it without a hook. Its
entry exports the store's hook as `useSupport()`, the same name in every support.

A support lives in `src/support/<name>/v<major>/` and is published as the
`./support/<name>/v<major>` export, with the same conditions as the main entry. `<major>` is the
major of the package it supports, and there is no unversioned entry. A new major of that package
gets a new folder, and the old one stays until a major release of expo-devtools removes it. The
support reads the installed version from the package's `package.json`, required in the same `try`
before the package itself, so a package whose own load throws is still checked. Another major is
reported like a missing package, with the entry to use. All versions of a support share one `id`,
and the start keeps the first support of an id and logs the others, since two providers of one
package would fight over it. It loads its package with a `require` directly inside a `try`
at module scope, which Metro treats as an optional dependency and which also catches a package whose
own load throws (see `detect-router.service.ts`). Its `configure()` turns the result into a
support, or into one with the install error, and never throws. Its default export holds the same
functions as its named exports, so a default import and a namespace import read alike. Types are
named exports only, re-exported from the package; in an app without it they stay unresolved and
become `any` under `skipLibCheck` (Expo's base tsconfig sets it).

This package's own typecheck resolves a supported package to its source through the `expo-source`
condition. For preview it also reads expo-file-system's published types through a `paths` entry,
since that package's source fails `noUnusedParameters` here.

The main bundle carries this package's `package.json`, which the agent reads for its version, so the
optional peers' names and the `./support/<name>/v<major>` export keys are in it as data. No support
code is. An app that imports a support also carries the supported package's `package.json`, for its
version.

## Redux

`src/support/redux/v5/`. Unlike preview it loads no package: the enhancer only needs `getState` and
`dispatch`, so `configure()` has nothing to require, no version to check and no error to return,
and there is no optional peer. It has no `Provider`, since the enhancer feeds its store directly, so
its `useSupport()` reads the stream store (`createStoreHook`) rather than an AxonStore filled by a
provider. The details, and the bridge for the deprecated setup, are in [redux.md](./redux.md).

## Query and SQLite

`src/support/tanstack-query/v5/` and `src/support/sqlite/v3/`. Both load no package, check no
version and have no `Provider`: `configure()` writes the client or the databases to the support's
AxonStore, and `useSupport()` reads it. Query keeps its topic. SQLite has a DevTools panel and no
topic, as before the move, and sets `openDatabaseFile` when it has a `client`, which the Files tab
finds in `supports`. The deprecated `query` and `sqlite` keys go through
`client/legacy-query-sqlite-config.service.ts`, the same kind of bridge as Redux's. The details are
in [query.md](./query.md) and [database.md](./database.md).

## Zustand

`src/support/zustand/v5/`. Like Redux it loads no package, checks no version and has no optional
peer, since a store only needs `getState`, `setState` and `subscribe`. It has no `Provider`. Stores
register through `withDevtools` or `attachStore` at any time; `configure()` subscribes to the ready
store and activates the registrations only once the start has finished with the support in
`supports`, so nothing subscribes with the devtools off. Its `useSupport()` reads the stream store.
The details are in [zustand.md](./zustand.md).

## Preview

`src/support/preview/v0/`, for preview 0.x. Its provider goes around the app with the devtools off as well. A preview is
a release bundle, so `enabled: __DEV__` is off inside it, and preview marks a preview broken when its
provider never mounts on that start. The docs tell apps to keep the devtools on in the bundles QA
switches between, since otherwise there is no panel to switch back from.

The store (`stores/preview-support.store.ts`) holds `status`, `previews` and `servers`.
`components/shared/preview-store-feed.component.tsx` sits inside preview's provider, calls
`usePreviewStatus()`, `usePreview()` and `useDevPreviewServersState()`, and writes their values to
the store after each render. So with the support configured, `usePreviewStatus()` runs on every start,
and in a debug build from Metro with preview's `enabled` and `devPreviewServers` on it does its one
look for dev servers.

The topic (`constants/preview-agent.const.ts`) is built in `configure()`, since switching to a preview
that isn't downloaded needs the config. Rows are `now`, then each dev server (`host:port`), then each
preview. Each new query calls the status's `refresh()` and answers `# wait:` until it is done, like
the storage topic's key listing. `switch <id>` and `default` need `--yes`, then restart through
preview's own `previewsStore.switchTo`, `devPreviewServersStore.switchTo` and `backToDefault`, after a
300 ms timer so the reply reaches the CLI before the app reloads. `download`, `update` and `delete
<id>` are the list's buttons: they call `previewsStore.download` and `previewsStore.remove`, as the
list does, and refuse where `PreviewRow` shows no such button (`download` on `available` only,
`update` on `update-available` only, `delete` on a preview with a download that isn't downloading).
They answer `# wait:` until preview's call ends, then read preview's `error`, since its store keeps a
failure there rather than throwing. `delete` on the chosen preview (`activeId`) restarts the app on
the default bundle, as preview's `remove` does, so it runs after the same timer. The prompt's
`preview` runs the same actions through `runAction` with `yes` set, answering a promise of the line
for one that waits, and reads the store through getters.

The tab renders preview's `PreviewList`, with the theme store's palette, which preview maps itself.
The list reads preview's own stores, the same state the support's store is filled from.
In React Native DevTools the provider mounts again with the panel (preview then reads the list on
open and confirms the start again, which changes nothing). The panel there is not preview's list,
which is built for a phone: it draws preview's `usePreviewListData` rows as a status line, two tables
(previews, and dev servers with their hosts) and a side pane, and its buttons call the functions the
list calls (`usePreview()`, `devPreviewServersStore`). Which buttons a row gets and how a typed host
is checked come from preview (`previewRowMain`, `previewRowCanDelete`, `hostToAdd`), so the two can't
drift. The list's two questions are asked in the pane, since a native alert would open on the device.
Preview before 0.8 lacks those exports, so the panel says to update it. The `preview` topic keeps
`previewRowActions` for its own refusals, and has no host actions.
