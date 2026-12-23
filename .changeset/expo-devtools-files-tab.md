---
"@axonpack/expo-devtools": minor
---

- **Files tab**: pass your `expo-file-system` module in `config.fileSystem.module` and the panel browses the document, cache and bundle folders, 50 entries a page
- **Preview a file**: its path, size, type and last change, with an image drawn, text up to 256 KB shown, or the hex of the first 8 KB
- **Share a file** through the share sheet on iOS, or on Android with `fileSystem.share`
- **Delete a file or folder** after a confirm, only with `fileSystem.allowDelete`, and never in the bundle folder
- **Redaction**: a file whose name `storage.redactKeys` matches is listed, but its contents are not shown or shared
- **The same tab in React Native DevTools**, sharing the folder and page with the device
