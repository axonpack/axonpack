---
"@axonpack/preview": minor
---

- **Draw the list your own way**: `usePreviewListData(labels)` returns what `PreviewList` works out to draw, its rows in order, its error banner in plain words, the default server and which servers answered, and looks for dev servers while mounted, as the list does
- **The list's rules as functions**: `previewRowMain(item)` and `previewRowCanDelete(item)` give a preview's buttons, `hostToAdd(text, hosts, labels)` checks a host for Add a host in the list's words, and `formatHost` and `runsFromServer` are exported too. The list itself uses them, so nothing it shows changes
