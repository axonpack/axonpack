---
"@axonpack/expo-devtools": minor
---

- **Files previews**: a `.json` or `.xml` file shows as a tree you can fold, and code files (`.ts`, `.js`, `.css`, `.md`, `.sql` and more) are highlighted, in the app and in React Native DevTools. A file with no extension that holds a JSON object or array is a tree too
- **Open in SQLite tab**: a database file in the Files tab opens in the SQLite tab with `sqlite.client`, for the rest of the session
- **`sqlite.client` alone** is now enough for the SQLite tab to show once the Files tab opens a database, with nothing in `sqlite.databases`
