---
"@axonpack/expo-devtools": minor
---

- **Overrides in in-app browsers**: a block or a response override now also answers a page's `fetch` and `XMLHttpRequest` in a WebView set up with `useDevtoolsWebView`, without reaching the network. A rule you add or change reaches a page that is already open
- **Query parameter order no longer matters**: an override for `?a=1&b=2` also answers `?b=2&a=1`. A missing, extra or different parameter still doesn't match
- **`network.persist`**: keeps your overrides, blocks and network conditions across app launches in a storage adapter you pass, such as `asyncStorageAdapter`. Off by default, and each kept rule is marked Persisted in the Overrides list
- **Saved rules apply from the first request**: with `network.persist`, requests at launch wait for the saved rules, in the app and in a wired-up WebView page, for 1.5 seconds at most
- **Preserve log**: the Network tab's Preserve log button is back. With `network.persist` it keeps the newest 200 requests and sockets across launches, marked Previous launch. Without it the button is greyed out
- **Resume a preview from the terminal**: `devtools preview download <id> --yes` also takes a `paused` preview and carries on its stopped download, and `delete` clears a paused one
- **Help for every command**: `devtools help <command>` works like `devtools <command> --help`, the `preview` actions have their own help, and `devtools apps --help` explains how to pick one app, device or Metro port when several run, with the messages you get when the flags don't
