---
"@axonpack/streaming-markdown": minor
---

- **New package**: a markdown component for React Native and Expo that is made for text still streaming in. Paragraphs, headings, nested lists, quotes, code blocks, bold, italic, strikethrough, inline code, links and autolinks, with light and dark colours, selectable text and screen reader roles.
- **Streaming**: only the last block is parsed again on each update (3.3 ms to 0.18 ms for a 56 KB reply), and finished blocks are not rendered again. An unclosed `**`, `*`, `~~` or backtick styles the rest of the last block, a half-typed link shows its label and a half-typed image shows nothing.
- **Code**: fenced code gets syntax colours when the app installs `@axonpack/react-pretty-print` (optional, `highlight` turns it off), a language label, a horizontal scroll and a Copy button with `allowCopy`. The button copies with `expo-clipboard` when the app installs it (optional), or calls `onCopy`. It no longer appears just because `onCopy` is set: `allowCopy` turns it on.
- **Tables**: GFM tables with column alignment, inline markdown in cells and a sideways scroll. While streaming, a table shows as soon as its header line arrives.
- **Task lists**: `- [ ]` and `- [x]` items show a check box. `onTaskToggle` makes it pressable and gets the item's source line and the new state.
- **Images**: `![alt](url)` shows a real image at the column's width with its own aspect ratio, or at a size set with `=200x100`. Only http and https load. `baseUrl` resolves relative addresses, `imageHeaders` adds request headers, `resolveImage` picks the source (async allowed), and `allowUrl` gets the last say on every link and image.
- **SVG images**: drawn with `react-native-svg` when the app installs it (optional), and a link to the file otherwise.
- **References and footnotes**: `[text][id]`, `[text][]` and `[id]` links and `![alt][id]` images, with the definition anywhere in the text, and `[^1]` footnote marks with their notes.
- **Callouts**: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and `[!CAUTION]` quotes get a coloured border and a title. The five colours are in the palette.
- **Extensions**: `extensions` turns on `++underline++`, `==highlight==`, `||spoiler||` (tap to show), `x^2^`, `H~2~O` `:emoji:` shortcodes, a typographer for curly quotes and dashes, definition lists (`Term`, then `: Definition`), and `frontmatter`, which hides the YAML at the top and hands it to `onFrontmatter`, and `html`: a small allowlist of tags (`<b>`, `<sup>`, `<kbd>`, `<br>`, `<a>`, `<img>`, `<details>` and a few more). Script, style, comments and event attributes are dropped, and addresses follow the same URL rules as markdown. They are off by default because the characters are common in plain text.
