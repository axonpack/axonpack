# Conventions

- **Comments — why, not what.** Do not add comments that restate what the code plainly does or repeat the function name. Keep comments only for non-obvious rationale, constraints, gotchas, or ordering requirements (e.g. "must run before render", "iOS issues no token on Simulator"). Prefer a self-explanatory name over a comment. `TODO(scope):` markers for deferred work are fine.
- **One component per file; composite views only compose.** A view like `network-view.component.tsx` imports and lays out `LogRow`, `OverviewStrip`, `DetailPanel` rather than defining them inline. Don't define helper components inside another component's file. When a component accrues multiple internal pieces (e.g. per-tab sections), promote it from a single file to its own folder — see `features/network/components/detail-panel/` (`index.tsx` entry point, one file per tab/section, `shared.styles.ts` for styles common across them).
- **File naming:** kebab-case with a role suffix — `*.ui.tsx` (atomic component primitive: `chip.ui.tsx`, `icon-button.ui.tsx`), `*.component.tsx` (composed domain UI: `log-row.component.tsx`), `*.const.ts` (constant/design token), `*.service.ts` (non-hook, non-React logic — e.g. installing a patch, running a side effect), `*.store.ts` (subscribe/notify state container), `*.util.ts` (pure helper), `*.client.ts` (a package's public factory/entry point). Match the existing suffix when adding files; introduce a new suffix only when none of the above fits.
- **Feature folders, with a layer subfolder underneath.** The path shape is
  `features/<feature>/<layer>/file.<layer-suffix>.ts(x)` — e.g.
  `features/network/components/log-row.component.tsx`,
  `features/network/utils/export-network-log.util.ts`,
  `features/network/services/patch-fetch.service.ts`,
  `features/network/stores/network-log.store.ts`. A feature's whole surface is one folder, so adding a
  tab is one folder and removing one deletes one folder. No existing feature's files move when another
  is added.

  | Layer         | Suffix            | Example                                                   |
  | ------------- | ----------------- | --------------------------------------------------------- |
  | `components/` | `*.component.tsx` | `features/network/components/log-row.component.tsx`       |
  | `constants/`  | `*.const.ts`      | `features/network/constants/resource-type-icons.const.ts` |
  | `services/`   | `*.service.ts`    | `features/network/services/patch-fetch.service.ts`        |
  | `stores/`     | `*.store.ts`      | `features/network/stores/network-log.store.ts`            |
  | `types/`      | `*.type.ts`       | `core/types/devtools-support.type.ts`                     |
  | `utils/`      | `*.util.ts`       | `features/network/utils/formatters.util.ts`               |

  **`core/` is for what more than one feature uses**, in the same layer subfolders:
  `core/components/ui/chip.ui.tsx`, `core/components/json-tree/`,
  `core/utils/themed-styles.util.ts`, `core/constants/theme.const.ts`,
  `core/stores/theme.store.ts`. The panel shell — the overlay, the panel, the tab bar, the theme
  picker, the toolbar — belongs here too: it hosts every feature and is owned by none.

  **`core/components/ui/` is a standing exception, not a promotion.** Every `*.ui.tsx` atomic
  primitive (`chip.ui.tsx`, `icon-button.ui.tsx`, `info-badge.ui.tsx`, `setting-row.ui.tsx`,
  `collapsible-section.ui.tsx`) goes there from the moment it's created — never inside a feature —
  because an atom composes no other named component and is reusable by construction, unlike a
  `*.component.tsx` (which does stay feature-scoped, e.g.
  `features/network/components/log-row.component.tsx` composes `InfoBadge`). It doesn't need a second
  feature to prove reuse first, which is what makes it different from the rule below.

  **Everything else earns `core/` by being needed twice.** Don't promote a file preemptively: it stays
  inside its feature until a second feature actually imports it. `client/create-devtools-client.client.ts`
  is outside both — one factory for the whole package, and the only thing at the root beside `index.ts`.

  **`agent/` and `cli/` are the two halves of the `devtools` command line tool**, and sit beside
  `features/` and `core/` with the same layer subfolders. `agent/` runs in the app:
  `constants/agent-topics.const.ts` holds the `AgentTopic` type and the `TOPICS` list,
  `services/install-agent.service.ts` puts `__AXONPACK_AGENT__` on `globalThis` in development, and
  `utils/run-query.util.ts` runs every query operation for every topic. `cli/` runs in Node and is
  bundled to `build/cli.cjs`: `cli.client.ts` is its entry point. Nothing in the app imports `cli/`,
  and `cli/` imports only types from `agent/`, so neither side pulls the other into its bundle.

  **A feature joins the tool with one file**, `features/<f>/constants/<f>-agent.const.ts`, which
  exports one `AgentTopic` (its rows, field getters and default columns, read from the feature's
  store, which has already redacted), plus one line in `TOPICS`. It writes no query code: filters,
  paging, sorting and output come from `run-query.util.ts`. Its test, seeded from the store, goes in
  the `__tests__/` folder beside it.

- **Stores are built on `createAxonStore`** (`src/core/stores/axon.store.ts`), which matches
  zustand's semantics without the dependency. Hand it the initial state and an actions factory
  `(set, get) => ({ ... })`; it supplies `getState`, `setState`, `getInitialState`, `subscribe` and
  `useStore`. Export the hook beside the store as `use<Name>Store`
  (`export const useNetworkViewStore = networkViewStore.useStore`). Components call that hook and
  never `useSyncExternalStore` themselves. A selector must return a value already in the state,
  never a fresh object. A store's own no-argument getter works as a selector too
  (`useThemeStore(themeStore.getPalette)`).
- **The stream stores are the one exception.** `network-log`, `console-log`, `performance`, `crash`
  and `storage` keep their own internals (ring buffers, a batched notify) and export their hook from
  `createStoreHook(store.subscribe)`, read with one of their getters:
  `useConsoleLogStore(consoleLogStore.isPaused)`.
- State that more than one surface shows (the in-app panel and the React Native DevTools tab) lives in
  a store, never in a view's `useState`, so a change on either side shows on both.
