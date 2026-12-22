# Theming

- [x] Light and dark colours, chosen from the device or by `colorScheme`
- [x] Colour overrides with `palette`, including the five callout colours
- [x] Per-element style overrides with `styles`
- [x] Selectable text and screen reader roles for headings and links
- [x] Screen reader labels: a code block's language reads as "ts code", a `<details>` summary is labelled with its words (`utils/inline-text.util.ts`) so the arrow isn't read, and the caret after a code block is hidden. The caret inside a paragraph is a nested `Text`, which a screen reader reads as part of the paragraph; there is no way to hide a nested span
- [ ] Replacing the component of an element, plugins, a pre-parsed tree

Styles are built per palette, because `StyleSheet.create` copies the colours it is given.
