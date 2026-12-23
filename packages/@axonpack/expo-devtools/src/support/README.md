# Supports

A support connects expo-devtools to another package. This folder holds one folder per supported
package, and inside it one folder per major version of that package. The supports so far are
`preview/v0`, for `@axonpack/preview` 0.x, `redux/v5`, for Redux 5 and Redux Toolkit 2,
`zustand/v5`, for Zustand stores, `tanstack-query/v5`, for TanStack Query 5, and `sqlite/v3`, for
`expo-sqlite` and `react-native-nitro-sqlite` databases.

## Background

Some packages have state worth seeing next to the network log and the console, and some need a tab
of their own. Preview was the first. Its list of builds belongs in the devtools panel, in the
panel's theme, and an agent should be able to switch builds from the `devtools` command line tool.

Putting that code in the main entry would make expo-devtools depend on every package it knows, and
name them. So the main entry knows no package. It accepts `config.supports`, a list of entries of
one small shape, and a support is the only place that names the package it connects to.

Three rules follow from that:

- The supported package stays an optional install. An app that doesn't use a support never loads it.
- A missing package, or one on another major, never throws. The support logs it with
  `console.error` and shows the same text in bold in its tab.
- The entry point carries the package's major, `@axonpack/expo-devtools/support/<name>/v<major>`,
  and there is no unversioned entry. A new major gets a new folder, and the old one stays until the
  next major release of expo-devtools.

The design notes, with the reasons for each choice, are in
[`notes/supports.md`](../../notes/supports.md).

## Structure

```
src/support/
  <name>/
    v<major>/
      index.ts                  the entry point: default export, named exports, config types
      configure.client.tsx      configure(): loads the package, returns a support or an error one
      constants/                the command line topic
      stores/                   the support's own store, read by useSupport()
      types/                    the config and useSupport() types, named after the store
      components/
        app/                    the tab in the on-device panel
        panel/                  the panel in React Native DevTools, laid out for a desktop
        shared/                 pieces both of them render, and what the Provider mounts
      __tests__/
```

The tab and the DevTools panel have different layouts, so each has its own folder under
`components/`. Both read the same `stores/` and the topic in `constants/`, so a change on one side
shows on the other. `components/panel/` exists once a support has a `Panel`. Every support but Query has one. The panel is DOM, like the built-in panels, and reuses their pieces from `devtools-remote-tab/`
(the Network panel's CSS, `JsonTree`, `SyncedInput`, `PanelSplit`, `PanelPane`,
`PanelSearchField`). A piece both surfaces render, such as a row
or a diff view, goes in `components/shared/`, created only when there is one; preview's store feed
lives there, since it belongs to the `Provider` and not to either surface. `shared/` imports nothing
from `app/` or `panel/`, and those two never import each other. A piece that other supports use too
goes in `core/`.

`redux/v5`, `zustand/v5`, `tanstack-query/v5` and `sqlite/v3` also keep the `services/` and
`utils/` layer folders, for Redux's enhancer, Zustand's `withDevtools`, the Query and SQLite actions
and their helpers. All four load no package (what they read is structural), so they have no version
check and no error case.

`configure.client.tsx` is the only file that loads the supported package. It does that with a
`require` inside a `try` at module scope, so Metro treats the package as optional, and it checks the
installed version before using it.

What a support can add, all optional (the shape is `DevtoolsSupport` in
`core/types/devtools-support.type.ts`):

| Field      | What it adds                                         |
| ---------- | ---------------------------------------------------- |
| `Provider` | A wrapper around the app, mounted with devtools off  |
| `Tab`      | A tab in the on-device panel, before Crashes         |
| `Panel`    | The same tab in React Native DevTools                |
| `topic`    | A topic for the `devtools` command line tool         |
| `context`  | Names in the Console tab's `>` prompt                |
| `error`    | Why the support can't run, shown in place of its tab |

Every support keeps its data in a store of its own, so the topic and the prompt read it without a
hook. Preview's is a `createAxonStore` that a component inside its `Provider` fills. Redux and Zustand have no
`Provider`: their stream stores (`createStoreHook`) follow the store the app hands them. The entry exports that store's hook
as `useSupport()`, under the same name in every support.

## Adding a support

Run the script, then replace its demo files:

```sh
node internal/module_scripts/new-support.js <name> <major> [--package <npm-name>]
```

It creates the folder below with a working store, tab, shared row, topic and test, and adds the
`package.json` export. With `--package` it loads that package in an optional `try` and checks its
major. Without it the support is structural and loads nothing. The steps below are what the script does and what it leaves for you.

1. Create `src/support/<name>/v<major>/`, where `<major>` is the major of the package you support.
2. Write `configure.client.tsx`. It reads the package's `package.json` and then the package itself,
   both with a `require` inside one `try` at module scope. It returns a support when the package
   loads on the right major, and a support with only an `id`, a `title` and an `error` (what to
   install, naming this entry) when it doesn't. It never throws.
3. Write the config type and the `useSupport()` data type in `types/<name>-support.type.ts`, and
   the store in `stores/`, which imports them. Store and `configure` files export no types. The
   store holds whatever the tab, the topic and the prompt show.
   Fill it from a small component in `components/shared/` that sits inside the support's `Provider`
   and calls the package's own hooks.
4. Write the parts you need: a `Tab` in `components/app/`, a `Panel` for React Native DevTools in
   `components/panel/`, a `topic` in `constants/`, and a `context` for the `>` prompt. Every part
   is optional. What both the tab and the panel render goes in `components/shared/`.
5. Write `index.ts`. The default export is named `<Name>Support` and holds the same functions as the
   named exports, so a default import and a namespace import read alike. Check it with
   `satisfies DevtoolsSupportModule<Config, Data>` from core. Export `useSupport()` and the config
   types, and keep types as named exports only. Don't re-export `DevtoolsSupport`: apps import it
   from `@axonpack/expo-devtools`.
6. Add the `./support/<name>/v<major>` export (same conditions as the other entries) and the
   optional peer dependency to `package.json`. Give the support the same `id` as every other
   version of it.
7. Update the docs: the Supports page and its reference entry, `REFERENCE.md`,
   `notes/supports.md`, and the changeset.
8. Test the three cases in `__tests__/`: package present, package missing, package on another
   major.
