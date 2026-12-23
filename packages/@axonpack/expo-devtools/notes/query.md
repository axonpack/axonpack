# Query

The app's TanStack Query cache: every query and mutation, live, with buttons to push a query into
each state a screen has to handle. Since the move to a support it lives in
`src/support/tanstack-query/v5/`, published as `./support/tanstack-query/v5`.

## Features

- [x] A support, `support/tanstack-query/v5`: its tab and `query` topic come through `supports`
- [x] The old `query` key still works, deprecated until the next major, by adding the support
- [x] `useSupport()` with the clients, and the queries and mutations while the tab is open
- [x] Hand the app's own query client over, with no new dependency
- [x] Lists queries with their key, status, observer count and when they last updated
- [x] Lists mutations with their key, status and when they were submitted
- [x] Updates live while the tab is open
- [x] Open a query to see its data or its error, and a mutation to see its variables too
- [x] Refetch, invalidate, reset or remove a query
- [x] Hold a query in loading or in error, and press again to put it back
- [x] The tab and the topic are there only while the support is in `supports`
- [ ] Search and filter the list
- [ ] Edit a query's data in place
- [ ] The same tab in React Native DevTools
- [x] `devtools query refetch|invalidate|reset|remove <id>` or `--where <clause>` from the CLI, through the tab's own action functions
- [x] More than one client: `clients` takes named clients, the tab shows a client dropdown (the Storage tab's `DropdownSelect`), and the CLI adds a `client` field and `<client>/<hash>` ids

## The move to a support

- **`v5` only.** v4 calls the loading status `loading` where v5 says `pending`, and a forced state
  writes the status by name, so one entry for v5 is all the "one entry per supported major" rule
  allows. A v4 entry would need its own forcing code.
- **Structural, like Redux and Zustand.** The tab only calls the client it is handed, so the support
  loads no package, checks no version and has no install error.
- **`configure()` sets the clients**, with the same unique-name check the start used to do. The
  topic left `TOPICS` and comes with the support, so `devtools topics` lists it only while the
  support is configured. The CLI's help for its actions stays in `cli/`, which runs in Node.
- **The old `query` key is a bridge**, in `client/legacy-query-sqlite-config.service.ts`: a key with
  a client adds this support through its own `configure()`. An explicit support wins, and the start
  logs that once.
- **The tab moved to the support order**, before Crashes.

## How it works

TanStack Query is not a dependency. The config takes the app's `QueryClient` the way the Storage tab
takes its stores, typed by shape, so an app without TanStack Query installs nothing and compiles.
The example app passes a real v5 client to that type, which is what keeps the shape honest. Only v5
is supported: v4 calls the loading status `loading` where v5 says `pending`, and forcing a state
writes the status by name.

The tab subscribes to both caches only while it is open. TanStack fires a cache event for every
fetch, and nothing reads the snapshot with the panel closed.

A forced state writes the query's state directly and keeps the state it replaced, so pressing the
same button again restores it. Loading sets `fetching` as well as `pending`, because v5's
`isLoading` needs both. While held there, a refetch from the app returns the last successful fetch
instead of starting a new one, so the screen stays loading until the button is pressed again. Every
other button puts the real state back first for the same reason. If the app fetched while a state
was held, pressing the button again still restores the older state; a refetch brings it up to date.

With several clients the store holds one list of rows, each tagged with its client, and the tab
filters by the chosen one. Each row keeps its own client, so Refetch, Invalidate, Reset and Remove
reach the cache the query lives in. A single `client` is named `default`, and ids stay plain hashes
while there is only one client, so nothing an existing app prints changes.

The CLI actions (`refetch`, `invalidate`, `reset`, `remove`) call the same functions as the buttons,
on the row's own client. `--where` finds its queries by running the topic's list query for their ids
with `type=query` added, so a clause means what it does in a list and a mutation is never touched.

There is no clear button. In every other tab it drops a log, and here it would empty the app's cache.
