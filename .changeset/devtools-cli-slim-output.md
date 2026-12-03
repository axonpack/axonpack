---
"@axonpack/expo-devtools": minor
---

- `devtools get <topic> <id> --pick <paths>` prints only those parts of a row, with dot and bracket paths such as `responseHeaders.content-type` or `items[0].id`. `--shape` prints each path's type and size with no values
- `--max-chars <n>` cuts every string at `n` characters and says how much was left. `--max-bytes <n>` stops a reply at `n` bytes and ends it with a `# truncated:` line that says how to go on
- `--grep <text> --context <n>` shows the field that matched and the text around the hit, not the whole row. `--exists` prints nothing and answers with exit code 0 or 1
- `--fields`, `--where` and `--sort` take dot paths and `row-bytes`, a row's size in bytes, on every topic. The Use with AI agents page lists the cheapest order of calls
