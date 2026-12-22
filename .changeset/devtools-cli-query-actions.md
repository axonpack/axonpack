---
"@axonpack/expo-devtools": minor
---

- `devtools query refetch|invalidate|reset|remove <id>` does what the Query tab's buttons do, in the query's own client. The id is the one `devtools query` lists: the hash, or `<client>/<hash>` with several clients. A bare hash works while only one client holds it
- `--where` takes the place of the id and acts on every matching query, such as `devtools query remove --where client=auth`. Mutations are left alone. The reply names how many queries it acted on and lists their ids
