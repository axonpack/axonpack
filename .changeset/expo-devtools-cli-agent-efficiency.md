---
"@axonpack/expo-devtools": minor
---

- `devtools` is cheaper for an agent to use. The defaults changed: `get` now prints one line of JSON (pass `--pretty` for the indented form), a network row in `get` shows its nearest 3 frames and leaves out `conditions` unless they differ from the defaults (pass `--full` for all of it), a list shows 20 rows instead of 50, and a reply stops at 8 KB (pass `--max-bytes` or `--full` to change that).
- `devtools get <topic> --where <clause>` or `--grep <text>` prints the newest matching row, so finding a row and reading it is one call.
- `devtools topics` lists only the topic, rows and actions; `--full` adds what a row is. `devtools --brief` prints a one-screen help.
- `DEVTOOLS_APP` and `DEVTOOLS_DEVICE` pick the app for every call when several run.
- A request's initiator no longer starts with the devtools' own capture frames in a bundled app.
