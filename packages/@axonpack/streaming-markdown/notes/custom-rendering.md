# Custom rendering

- [x] `renderers`: a function per node type, block and inline, with the drawn `children` and `renderDefault()`
- [x] `onLinkLongPress`
- [x] Pre-parsed blocks as input (`blocks`)
- [x] Plugins for custom inline syntax (`plugins`, a `custom` node; the example app has mentions and hashtags). Patterns are made sticky once and cached in a WeakMap, and tried only at a word start, so plain text costs one character test per position
- [ ] Embedded components from a tag-to-component map

`renderers` is checked in `Block` and `Inline` before the built-in switch, which moved into a `draw` function so `renderDefault` can call it. There is no separate `renderRule` hook: a renderer per type already covers every node, and wrapping the built-in element is `renderDefault()`. Per-URL link styling is a `link` renderer, so there is no extra prop for it.
