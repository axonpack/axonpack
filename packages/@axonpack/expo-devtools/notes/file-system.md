# Files

The Files tab: the document, cache and bundle folders of the `expo-file-system` module the app
passes, with a preview of each file. The same tab is in React Native DevTools.

## Features

- [x] Pass the app's `expo-file-system` module in the config; this package depends on nothing new
- [x] The tab is hidden until a module is passed
- [x] Browse the document, cache and bundle folders and the folders inside them, 50 entries a page
- [x] Size and last change for each file
- [x] Preview an image, text up to 256 KB, or the hex of the first 8 KB of anything else
- [x] JSON and XML text as trees, and code highlighted by the file's extension
- [x] Open a SQLite database file in the SQLite tab, with the SQLite support's `client`
- [x] Copy a file's path
- [x] Share a file through the share sheet (iOS by itself, Android with a share function passed in)
- [x] Hide the contents of a file whose name the Storage redaction list matches
- [x] Delete a file or a folder after a confirm, only when the app allows it, never in the bundle
- [x] The same tab in React Native DevTools
- [ ] Search the names in a folder
- [ ] A `files` topic for the `devtools` command line tool
- [ ] Share from React Native DevTools

## Decisions worth knowing

- **Passed in, not imported.** `expo-file-system` is native code an app may not want, so the app
  passes the module itself, the way SQLite takes the open database. `ExpoFileSystemLike` is the part
  of the `File` / `Directory` / `Paths` API the tab calls; the example app typechecks the real module
  against it, which keeps the type honest. The legacy API is not supported.
- **The first bytes come from a file handle.** `file.open().readBytes(n)`, awaited, then the handle is
  closed. `readBytes` is sync in SDK 57 and async in 58, and `await` covers both. `file.slice()` is not
  used: it builds a Blob from bytes, which React Native's BlobManager refuses on the device.
- **`listAsRecords` when it is there.** `Directory.list()` builds on it but makes a native object per
  entry. It is in the native type only, not the public one, so the tab calls it when it exists and
  falls back to `list()`.
- **Pages of 50, like SQLite.** The listing is one synchronous call and sorting needs only names, so the
  whole folder is listed and sorted, and only the page on screen reads each file's size and date.
- **Previews read the head, not the file.** The first 8 KB decide text or binary (a NUL byte means
  binary) and are what the hex view shows. Text is read whole only up to 256 KB, since one `Text`
  holding megabytes stalls the panel.
- **Text is drawn by `@axonpack/react-pretty-print`, picked by extension.** Already a dependency, and
  the DevTools Network panel draws bodies with it, so the Files pane reuses that panel's tree and
  primitives. The extension decides. Only a name with no dot at all is sniffed: text that starts
  with `{` or `[` and parses is a JSON tree, since apps often write JSON under a bare name. A `.txt`
  or a dotfile such as `.env` holding JSON stays text. JSON or XML that won't parse falls back to highlighted text, since a broken file is often
  the one being looked for. `prettyPrintTheme` moved to `core/utils` once the app's sheet needed it
  too; the sheet swaps its browser font stack for `MONOSPACE`.
- **Open in SQLite tab registers a file name, not a connection.** It adds `{ name, path }` to the
  SQLite store for the session and lets the SQLite support's `client` open it, the same path as a database
  registered by file name, so opening errors show in the SQLite tab as they do there. A file counts
  as a database by extension or by the 16-byte `SQLite format 3\0` header the preview already read.
  A name already registered with `db`, or the same name and folder, is reused. The client is
  kept even with no databases, which is what lets an app with none registered use the button. Since
  SQLite became a support, the Files tab asks `supports` for one with `openDatabaseFile` and never
  imports the support, so the button names that support's tab. The
  in-app tab choice became `devtoolsTabStore` (a store, not panel state) so the sheet can switch
  tabs, and the tab bar now follows the shown tab to name the tool you came from.
- **Redaction reuses Storage's list.** `storage.redactKeys` already names the app's secrets, so a file
  called `session` is listed with its size and date, but nothing of it is read or shared.
- **Deleting is refused below the button.** The delete call checks `fileSystem.allowDelete` and the
  bundle's read-only flag itself, so no caller can delete what the app did not agree to.
- **Share needs a file URL.** React Native's `Share` takes one on iOS only, so Android gets Share only
  when the app passes a function, such as `expo-sharing`'s.
- **In React Native DevTools an image is a data URL.** The page can't load the app's `file://` URLs,
  so the pane reads an image up to 2 MB whole and draws it from base64. A bigger one is only named.

## Won't do

- **Folders outside the app's sandbox.** The OS gives an app its own folders and nothing else.
