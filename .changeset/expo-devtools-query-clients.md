---
"@axonpack/expo-devtools": minor
---

- `query.clients` takes several named TanStack Query clients, `{ name, client }` each. `query.client` still works
- The Query tab shows a client dropdown when there is more than one client
- `devtools query` has a `client` field (`--where client=<name>`), and ids are `<client>/<hash>` with several clients. `get` also accepts the bare hash when only one client holds it
