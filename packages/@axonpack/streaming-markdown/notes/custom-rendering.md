# Custom rendering

- [x] `renderers`: a function per node type, block and inline, with the drawn `children` and `renderDefault()`
- [x] `onLinkLongPress`. With it set, a paragraph or heading holding a link isn't selectable (`utils/selectable.util.ts`), since on iOS a long press inside selectable text also opens the Copy bubble
- [x] Pre-parsed blocks as input (`blocks`)
- [x] `blockSource(source, block, options?)` (`utils/block-source.util.ts`): a block's markdown from its `b<line>` key up to the next top-level block, for copy-as-markdown. A custom item in the system text selection menu isn't possible without native code, so the docs show a long-press renderer instead
- [x] Plugins for custom inline syntax (`plugins`, a `custom` node; the example app has mentions and hashtags). Patterns are made sticky once and cached in a WeakMap, and tried only at a word start, so plain text costs one character test per position
- [x] Embedded components from a tag-to-component map (`components`), block-level only, attributes cleaned in `readComponentTag`, addresses through `safeUrl` with `'embed'` at draw time. `<details>` and components share `tagBody` for finding the matching closing tag. Video is a `video` entry in the same map: a player needs a native module, so the package has none

`renderers` is checked in `Block` and `Inline` before the built-in switch, which moved into a `draw` function so `renderDefault` can call it. There is no separate `renderRule` hook: a renderer per type already covers every node, and wrapping the built-in element is `renderDefault()`. Per-URL link styling is a `link` renderer, so there is no extra prop for it.
