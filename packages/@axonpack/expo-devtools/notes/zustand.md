# Zustand

The state of each Zustand store the app shows, every change to it, and a way to set a value from the
panel. It is a support, `src/support/zustand/v5/`, published as `./support/zustand/v5`. Nothing of
it is in the main entry, the tab bar, the panel or the topic list.

## Features

- [x] A support, `support/zustand/v5`: its tab, topic and `>` prompt name come through `supports`
- [x] `withDevtools(initializer, { name })`, which works as `create(withDevtools(...))`, inside
      `create<T>()(...)` and with `createStore`
- [x] `attachStore(store, { name })` for a store you can't wrap, returning an unsubscribe
- [x] `name` is required, and a later store with the same name replaces the earlier one
- [x] `redact` on each store, run before the tab, the CLI and the prompt see a state
- [x] Stores registered before the start are picked up at the start
- [x] With the devtools off, or without the support in `supports`, nothing subscribes
- [x] `disabledByDefault` on `configure()`
- [x] `useSupport()` with the store names, the changes and whether it is paused
- [x] `zustand` in the `>` prompt: `stores`, `state(name)`, `set(name, path, value)`
- [x] The current state of each store as a tree
- [x] A list of changes: store, time and the keys that changed
- [x] Open a change to see a diff against the state before, and the state after
- [x] Set a top-level or nested value, typed as JSON
- [x] Search the list by store and key, pause recording, clear it
- [x] The `zustand` topic for the agent CLI
- [x] The same tab inside React Native DevTools: changes with their diff, each store's state, set a
      value, search, pause and clear, over the same stores

## How it gets the changes

There is no package to require and no version to check. A store only needs `getState`, `setState`
and `subscribe`, so the support can never find zustand missing or on the wrong major. The entry is
`v5` because that is Zustand's current major. `ZustandStoreLike` is structural, so the package needs
no zustand types.

`withDevtools` is a middleware in Zustand's own shape: it calls the initializer with `(set, get,
api)`, hands the state back untouched, and registers `api` under the name. Nothing is patched or
wrapped, so the store behaves the same with the devtools on or off. `attachStore` registers a store
directly.

Registering only keeps a reference in a `Map` by name. `configure()` waits for the devtools' ready
store, and only once the start has finished with the support in `supports` does it call
`zustandStore.activate()`, which subscribes to every store registered so far and to each one
registered after. So a store made at import time, before the provider renders, is picked up, and
with `enabled: false` nothing ever subscribes.

## Decisions worth knowing

- **Named `attachStore` and `redact`.** Plain names for what they do: attach a store that exists,
  and change what the tab sees.
- **Replace by name.** Fast Refresh makes a store again on every save. The new one takes the old
  one's place and the old subscription is dropped. The unsubscribe from an older registration does
  nothing once it has been replaced.
- **A `redact` that throws drops that change.** Showing the raw state would leak what `redact` was
  meant to hide.
- **States are held by reference.** Zustand replaces the state object on every `set`, so the row
  keeps both objects and copies nothing. `redact` runs once per state object.
- **The diff is the one the Redux tab uses** (`core/utils/diff-state.util.ts` and
  `core/components/state-diff.component.tsx`). Each row's diff is worked out once and kept in a
  `WeakMap`, since the row, the search and the CLI all read it.
- **Setting a value goes through the store's own `setState`, with `replace: true`.** Only the objects
  along the path are copied, so actions and every other branch keep their reference. An empty path
  is refused: it would replace the whole state, actions included.
- **The current state is read live from each store.** It follows every change while recording; paused, the panels are not told, so they stop refreshing.
- **A stream store.** Changes arrive continuously, so the store is a ring buffer of 200 with a
  batched notify, the shape of the Redux and navigation logs.
- **The tab lives in `components/app/`**, and the panel in React Native DevTools (`components/panel/`). It is DOM, like the built-in panels, and reuses their pieces: the Network panel's classes and `JsonTree`, `SyncedInput` for fields, and `PanelSplit`, `PanelPane` and `PanelSearchField` from `devtools-remote-tab/components/`. The diff is core's React Native `StateDiff`, which the tab draws through react-native-web. The search runs through one util both surfaces call. Not walked in React Native DevTools by hand yet.
- **The example app's Zustand screen has two stores**: a `create()` hook wrapped in `withDevtools`,
  with a counter and a todo list for nested diffs, and a vanilla store shown with `attachStore`.
  Installing the real zustand there is what typechecks `withDevtools` against it.

## Zustand 4

A scratch test against Zustand 4.5.7 passed for `create`, `createStore`, `attachStore` and setting a
value. The types are checked against Zustand 5 only, so the docs say no more than that.

- **Refresh rate.** Every change is recorded at once, but subscribers are told at most once per 300 ms, about 3 times a second (`UI_NOTIFY_INTERVAL_MS` in `core/utils/coalesce-notify.util.ts`, one timer shared by every store, so they redraw in one pass), with a trailing call so the panels end on the newest state. Paused, nothing is told. Clear, reset, pause and picking a store show at once.

- **Store dropdown.** One shared component per surface (`core/components/store-select.component.tsx`, `devtools-remote-tab/components/panel-store-select.component.tsx`), shown with two or more stores. Stores in creation order, the first picked by default, **All stores** last with a warning since it is the heavy view. The pick lives in the support's store and falls back to the first store when the picked one is gone. It does not survive a reload: that would need storage.

## Won't do

- **Time travel**, for the reason the Redux tab gives.
