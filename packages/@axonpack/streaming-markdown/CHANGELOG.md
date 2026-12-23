# @axonpack/streaming-markdown

## 0.2.0

### Minor Changes

- 3737281: - **Smooth streaming**: `smooth` shows the text a few words at a time at a steady pace (30 words a second, or `{ rate }`) instead of in bursts, and fades each new word in (`{ fade }` sets the milliseconds, `false` turns it off). A backlog of more than a second is cleared in about a second.
  - `onStreamingEnd` is called once when `streaming` has turned false and every word is shown.
  - The word fade and `fadeIn` stay off while the system Reduce Motion setting is on.

### Patch Changes

- 1c817e1: - An SVG with a `width` and `height` but no `viewBox` now scales to the preview box instead of staying its own size in the corner
  - An SVG that does not parse shows its code instead of an empty box, with no console error
- Updated dependencies [25783b7]
  - @axonpack/react-pretty-print@0.2.0

## 0.1.2

### Patch Changes

- 8ee33f5: - Built and tested on Expo SDK 58 (React Native 0.88, React 19.3). The peer ranges are unchanged, and older SDKs are no longer tested
  - Typechecks against React Native 0.88's stricter types

## 0.1.1

### Patch Changes

- 3a24945: - Set `repository.url` to `git+https://github.com/axonpack/axonpack.git`, so npm no longer corrects it on publish

## 0.1.0

### Minor Changes

- f8e9a87: - **New package**: a markdown component for React Native and Expo that is made for text still streaming in. Paragraphs, headings, nested lists, quotes, code blocks, bold, italic, strikethrough, inline code, links and autolinks (only `http`, `https`, `mailto` and `tel`; anything else, such as `javascript:`, stays text), with light and dark colours, selectable text and screen reader roles and labels.
  - **Streaming**: only the last block is parsed again on each update (3.3 ms to about 0.02 ms for a 56 KB reply), and finished blocks are not rendered again. `fadeIn` fades each new block in as it arrives. `holdUntilDone={['code', 'table']}` shows a placeholder until a code block or table is complete. `virtualized` draws the blocks in a `FlatList` for very long texts. An unclosed `**`, `*`, `~~` or backtick styles the rest of the last block, a half-typed link shows its label and a half-typed image shows nothing.
  - **Code**: fenced code gets syntax colours when the app installs `@axonpack/react-pretty-print` (optional, `highlight` turns it off), a language label, a horizontal scroll and a Copy button with `allowCopy`. The button copies with `expo-clipboard` when the app installs it (optional), or calls `onCopy`. It no longer appears just because `onCopy` is set: `allowCopy` turns it on. `allowWrap` adds a Wrap button that wraps long lines instead of scrolling. `allowSvgPreview` draws a finished svg fence as the picture, with a Code button to see the source.
  - **Tables**: GFM tables with column alignment, inline markdown in cells and a sideways scroll. While streaming, a table shows as soon as its header line arrives.
  - **Task lists**: `- [ ]` and `- [x]` items show a check box. `onTaskToggle` makes it pressable and gets the item's source line and the new state.
  - **Images**: `![alt](url)` shows a real image at the column's width with its own aspect ratio, or at a size set with `=200x100`. Only http and https load. `baseUrl` resolves relative addresses, `imageHeaders` adds request headers, `resolveImage` picks the source (async allowed), and `allowUrl` gets the last say on every link and image.
  - **SVG images**: drawn with `react-native-svg` when the app installs it (optional), and a link to the file otherwise. Script, style, foreignObject and event attributes are removed first, and links inside go through the URL rules.
  - **References and footnotes**: `[text][id]`, `[text][]` and `[id]` links and `![alt][id]` images, with the definition anywhere in the text, and `[^1]` footnote marks with their notes, under a thin line labelled Footnotes.
  - **Callouts**: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and `[!CAUTION]` quotes get a coloured border and a title. The five colours are in the palette.
  - **Custom rendering**: `renderers` draws any block or inline node your own way. Each function gets the node, its content already drawn, and `renderDefault()` to wrap the built-in element. Return `undefined` to keep the built-in one. `onLinkLongPress` gets a link's address when it is held down; a paragraph or heading with a link then can't be selected. `blocks` draws a document parsed elsewhere, such as on a server. `blockSource` gives back a block's markdown, for a Copy as markdown action. `plugins` adds inline syntax of your own, such as `@mentions` and `#tags`, each with an optional `render`. `components` draws your own components from tags such as `<Chart data="1,2" />`, with `on*` and `style` dropped and addresses checked, and `video` can map to your player.
  - **Text size**: `allowFontScaling` and `maxFontSizeMultiplier` control how far the system font size setting scales text, and `numberOfLines` cuts each paragraph, heading, list item and cell with an ellipsis. `maxBlocks` draws only the first few blocks, for a preview.
  - **Right-to-left**: `direction="auto"` aligns each block by its first letter, so Arabic and Hebrew read right to left with list markers and quote borders on the right. `"ltr"` and `"rtl"` set one direction for all.
  - **Extensions**: `extensions` turns on `++underline++`, `==highlight==`, `||spoiler||` (tap to show), `x^2^`, `H~2~O` `:emoji:` shortcodes, a typographer for curly quotes and dashes, definition lists (`Term`, then `: Definition`), and `frontmatter`, which hides the YAML at the top and hands it to `onFrontmatter`, `math`: `$x^2$`, `\(x\)` and `$$` blocks, read as Unicode text (x², Δ, a/b) unless a renderer typesets them, with prices such as `$5 and $10` left alone, and `html`: a small allowlist of tags (`<b>`, `<sup>`, `<kbd>`, `<br>`, `<a>`, `<img>`, `<details>` and a few more). Script, style, comments and event attributes are dropped, and addresses follow the same URL rules as markdown. They are off by default because the characters are common in plain text.
