# Redux

The actions a Redux store reduced, what each one changed, and a way to dispatch one from the panel.
Since the move to a support it lives in `src/support/redux/v5/`, published as
`./support/redux/v5`, and nothing of it is hardwired in the tab bar, the panel or the topic list.

## Features

- [x] A support, `support/redux/v5`: its tab, topic and `>` prompt name come through `supports`
- [x] `useSupport()` with the actions, the state and whether it is paused
- [x] `redux` in the `>` prompt: `state`, `actions`, `dispatch(action)`, for the picked store
- [x] More than one store: `devtoolsReduxEnhancer({ name })`, a store dropdown on both surfaces
- [x] The old setup still works, deprecated until the next major: the main entry's enhancer (the
      same function) and the `redux` key, which the start turns into the support
- [x] Works with Redux Toolkit's `configureStore` and with plain `createStore`
- [x] A list of actions: type, time and payload
- [x] Open an action to see it, the state after it, and a diff against the state before
- [x] The current state of the store as a tree
- [x] Dispatch an action typed as JSON, or a recorded one again
- [x] Allow and deny lists by action type, exact or by pattern, set in the config
- [x] Stop recording a type from the panel, and take it back off the list
- [x] Search the list, pause recording, clear it
- [ ] Redact values from an action or the state before they are stored
- [x] The same tab inside React Native DevTools: actions, the open action with its diff, the current
      state, dispatch, the types not recorded, search, pause and clear, over the same stores
- [ ] Export as JSON, copy as Markdown

## How it gets the actions

This package takes no redux dependency, for the reason the Storage tab takes no storage library.
The app adds a store enhancer to the store it already creates. The enhancer wraps the store's
`dispatch`: it reads the state, passes the action on, reads the state again, and hands all three
to the tab's store. Until the provider has started with `enabled: true` it only passes actions on,
so shipping it to production costs one function call per dispatch.

**It goes after `applyMiddleware`.** Redux Toolkit puts the middleware enhancer first in
`getDefaultEnhancers()`, so `concat` places this one inside it, next to the reducer. From there it
sees every plain action that reaches the reducer, including the ones a thunk dispatches, and none
of the functions the thunk middleware already handled. Placed outside the middleware instead, it
would see the thunk function and miss what the thunk dispatched, because middleware dispatches
through its own chain.

## The move to a support

- **The only code is in `src/support/redux/v5/`.** The main entry re-exports the enhancer as a
  deprecated binding of the same function, and `client/legacy-redux-config.service.ts` is the whole
  bridge for the deprecated `redux` key: at start it calls the support's own `configure()` with the
  key's options and adds the result to `supports`, so both ways run the same path. It also does that
  with no key when a store already used the enhancer before the start, since that alone used to
  show the tab. A store created after the start that way gets no tab; the support in `supports`
  covers that case.
- **The bridge `require`s `configure` inside the function.** Metro still bundles the support's files
  (it bundles every reachable `require`), but an app on neither way never evaluates the tab's code.
  The enhancer re-export already pulled the store, the enhancer and the type-list util into the main
  bundle before the move, so that part is unchanged. Both go with the deprecated API.
- **An explicit support wins over the key**, and the start logs that once with `console.error`, after
  the console patch like a support's own error. With `enabled: false` the bridge does nothing.
- **No package to require and no version to check.** The enhancer is structural, so `configure()`
  can't fail and has no error case. `v5` names Redux 5, which Redux Toolkit 2 uses. There is no
  optional peer dependency.
- **`configure()` sets the lists and the pause at call time**, not in a provider: the support has no
  provider, and the enhancer reads the lists on every dispatch. Recording waits for both
  `configure()` and the end of the start (`devtoolsReadyStore`), so the enhancer still only passes
  actions on until the provider has started with `enabled: true`.
- **The tab is in the support order**, so it now sits after the feature tabs and next to the other
  supports, before Crashes. With the support in `supports` it shows before any store uses the
  enhancer; the topic stays `off` until one does.

## Decisions worth knowing

- **States are held by reference.** Redux never mutates a state, so the row keeps the object the
  reducer returned and the one before it. Nothing is copied or serialised when an action arrives.
- **The diff is worked out when a row is opened, not when it is recorded.** It walks both states
  and skips any branch whose reference did not change, which is what immutable updates make cheap.
  It stops at 200 changes, since an action that replaces a whole slice is not readable past that.
  A row whose reducer returned the same object says "no change" without diffing at all.
- **The current state is read live from the store.** It follows every action while recording, filtered out or not, the way the Navigation tab's route follows every move.
- **The deny list wins over the allow list.** A type allowed by a broad pattern can still be
  dropped by name, which is the case the panel's "stop recording this type" button serves.
- **Dispatching from the panel skips middleware placed outside the enhancer.** The enhancer only
  holds the store underneath that middleware. The reducer runs and the row is recorded, but a
  saga or a listener middleware does not see the action.
- **Named stores.** `devtoolsReduxEnhancer({ name })` keeps each store under its name, and every
  row carries its store. An unnamed store is `store`, then `store 2`; a name already taken replaces
  the old store, so a store Fast Refresh makes again takes its place (an unnamed one becomes the
  next `store N`). The picked store lives in the Redux store, not the view store, so the tab, the
  panel and the `>` prompt follow the same one. The CLI lists every store and adds the `store`
  column only once there are two. With one store everything looks as before.
- **The DevTools panel** is the Redux panel in React Native DevTools (`components/panel/`). It is DOM, like the built-in panels, and reuses their pieces: the Network panel's classes and `JsonTree`, `SyncedInput` for fields, and `PanelSplit`, `PanelPane` and `PanelSearchField` from `devtools-remote-tab/components/`. The diff is core's React Native `StateDiff`, which the tab draws through react-native-web. The search runs through one util both surfaces call. Not walked in React Native DevTools by hand yet.
- **The example app's Redux tab is a Redux Toolkit store.** It has a counter, a todo list for
  nested diffs, a thunk, a ticker that fires an action 20 times a second to deny from the panel, and
  an `analytics/*` action the config denies. Installing the real toolkit there is what typechecks
  the enhancer against it.
- **A stream store.** Actions arrive continuously, so the store is a ring buffer of 200 with a
  batched notify, the shape of the navigation and console logs.

- **Refresh rate.** Every change is recorded at once, but subscribers are told at most once per 300 ms, about 3 times a second (`UI_NOTIFY_INTERVAL_MS` in `core/utils/coalesce-notify.util.ts`, one timer shared by every store, so they redraw in one pass), with a trailing call so the panels end on the newest state. Paused, nothing is told. Clear, reset, pause and picking a store show at once.

- **Store dropdown.** One shared component per surface (`core/components/store-select.component.tsx`, `devtools-remote-tab/components/panel-store-select.component.tsx`), shown with two or more stores. Stores in creation order, the first picked by default, **All stores** last with a warning since it is the heavy view. The pick lives in the support's store and falls back to the first store when the picked one is gone. It does not survive a reload: that would need storage.

## Won't do

- **Time travel.** The Redux DevTools extension can jump the store to any past state. The store
  would go back and the rest of the app would not: a request in flight, a screen already left.
