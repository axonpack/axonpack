---
"@axonpack/preview": minor
---

- **See what's published**: `preview list` shows each published preview once, with its title, id, when it was last published and the platforms and builds it's listed for, newest first
- **Narrow the list**: `--platform`, `--key <key>` or `--current` (this project's own build), `--all` for builds with no previews left, and `--json` for scripts
- **Pick previews to unpublish**: `preview unpublish` with no id, in a terminal, shows the previews as a checklist. Space ticks, `a` ticks all, Enter removes the ticked ones (or the one under the cursor) after asking, Esc or Ctrl-C leaves with nothing removed. `--yes` skips the question
- **Unpublish several at once**: `preview unpublish pr-41 pr-42 pr-43`
- **Unknown ids are pointed out**: `preview unpublish` warns about an id that isn't published and points at `preview list`, and still removes the others
