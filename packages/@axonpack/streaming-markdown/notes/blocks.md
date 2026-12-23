# Blocks

- [x] Paragraphs and hard line breaks
- [x] Headings with `#` and with `===` or `---` underlines
- [x] Horizontal rules
- [x] Block quotes, nested
- [x] Bullet and numbered lists, nested, with the start number kept
- [x] Fenced and indented code blocks, shown in a sideways scroller
- [x] Tables with column alignment, in a sideways scroller
- [x] Task lists, with `onTaskToggle`
- [ ] Images
- [ ] Code highlighting, language label and copy button
- [x] Footnotes, shown where they are written, with indented lines continuing them. A hairline labelled "Footnotes" for screen readers sits above each run of them
- [x] Callouts (`> [!NOTE]`, tip, important, warning, caution), coloured from the palette
- [x] Definition lists (`definitionList` extension): a term line, then `: ` lines. A blank line ends the list, so a finished list is never changed by the one after it, which keeps the streaming parser's frozen blocks valid
- [x] Frontmatter (`frontmatter` extension): a `frontmatter` block that renders nothing, handed to `onFrontmatter` once closed. Only the document's first line counts (`run`'s `top` flag, so a quote or footnote on line 0 can't start one). While streaming an unclosed one hides the rest, because the YAML would otherwise flash as a rule and a setext heading
- [x] `<details>` with `<summary>` (`html` extension), parsed to its matching `</details>`, nested ones counted
- [x] `smooth`: text shown a few words at a time at a steady pace, each new word fading in
- [x] `onStreamingEnd`, called once when the stream is over and every word is shown
- [x] No fading while the system Reduce Motion setting is on
- [ ] Fading words inside a link, inline code or a table cell
- [x] Math blocks (`math` extension, `utils/parse-math.util.ts`): `$$` or `\[` alone on a line up to the closing line, or `$$ x $$` on one line. Open blocks are `open: true` while streaming

A block's key comes from the line it starts on (nested blocks too, so a task item's key is its source line for `onTaskToggle`), so it keeps its identity as text arrives below it. A nested list works with two or three spaces of indent, because model output is rarely exact about it. An unclosed code fence renders as code at once, since holding it back would restyle the whole snippet when the closing fence lands.

Tables (`utils/parse-table.util.ts`) need a delimiter row with as many cells as the header. While streaming, a header that starts with `|` and sits at the end of the text is already a table, so the row of pipes never shows. Rows are flex rows; each cell reports its width with `onLayout` and the column takes the widest, so columns line up without a fixed width.

Not planned: native rendering, which would break Expo Go and web.

## Code highlighting

Fenced code is coloured by `@axonpack/react-pretty-print`, an optional peer dependency. `utils/highlighter.util.ts` asks for it with a `require` inside try/catch (the same pattern `expo-devtools` uses for its optional support packages), so a missing package means plain code, no throw and no log, and the first render is already coloured. `highlight={false}` forces plain. `format` is always off so the reply's indentation is kept. Fence aliases live in `constants/fence-alias.const.ts`; an unknown language is `plain`. The Copy button shows only with `allowCopy`. It calls `onCopy`, or else `expo-clipboard` (an optional peer, loaded in `utils/clipboard.util.ts` the same way), and is hidden when neither is there. The label reads "Copied" for 1.5 s. `allowSvgPreview` draws a closed svg or xml fence holding `<svg>` with `SvgXml` (`components/svg-preview.component.tsx`), after `sanitizeSvg` in `utils/svg.util.ts`, which SVG images also go through. It drops script, style, foreignObject, the animation elements, and event and `style` attributes. An `<image href>` inside an SVG would fetch from model output, so it goes through `safeUrl` and the app's `allowUrl` like any image. `allowWrap` adds a Wrap switch per block that drops the sideways `ScrollView`, so the text wraps at the block's width.

`allowFontScaling`, `maxFontSizeMultiplier` and `numberOfLines` go into `env.textProps`, which every root `Text` spreads. Nested spans inherit from their root, so they don't need it. `numberOfLines` therefore limits each paragraph, heading, list item and cell on its own, not the whole document. `maxBlocks` slices the parsed blocks before drawing; the parser still sees the whole text, so frozen blocks stay frozen.

`direction` (`utils/direction.util.ts`): `auto` takes the first letter with a direction in the block, skipping code and math, cached per block object. On the web each block is wrapped in a View with a `dir` attribute, which react-native-web needs to flip start and end. On native, Yoga's `direction` is not used, because iOS then draws right-aligned text on the left; instead a block whose direction differs from the app's gets a flipped sheet from `flipStyles` (rows reversed, start and end swapped, `textAlign` and `writingDirection` on `text`, code styles untouched). The theme uses `marginEnd`, `paddingStart` and `borderStart*` so that swap has something to work on. Checked on iOS and the web in an LTR app; an RTL app and Android are not checked yet.

`fadeIn` wraps each block in `components/fade-in.component.tsx`, an `Animated.View` on the native driver. It reads `skip` once on mount, and the Markdown sets it from a ref that turns true after the first render, so blocks from the first render show at once and a growing block never fades again (its key, `b<line>`, stays the same).

`smooth` (`hooks/use-smooth-text.ts`, `utils/smooth-text.util.ts`) sits in front of the parser: the Markdown parses the paced prefix instead of `children`, so the parser still re-parses only the last block, and the prefix only ever grows. `smoothStep` moves the shown text on by whole words (`\S+\s+`; a last word without a space waits until `streaming` is false) at `rate` words a second, or at the size of the backlog a second, whichever is more, which bounds the lag. One interval of 40 ms runs only while words wait or a fade runs, and a new text does not restart it, because text arriving more often than a tick would then never see one. Text that is replaced rather than extended is shown whole. The text is parsed as streaming until the last word is out (`live`), so healing still hides half-typed markers. `onStreamingEnd` fires when `live` goes from true to false. `fade` is `utils/fade-tail.util.ts`: `wordFades` turns the ticks' timestamps into one opacity per word from the end, and `fadeLast` swaps those words in the last block for `fade` inline nodes, a colour with alpha (nested `Text` can't take opacity), only down to the first link or code node. Finished blocks stay the same objects. `use-reduce-motion.ts` reads `AccessibilityInfo`; it starts false and updates when the setting changes. Off by default because it delays the text by design.

`holdUntilDone` (`components/placeholder.component.tsx`): a code block is held while `open`; a table while it is the last block and `streaming` is on, since a table has no closing marker. `env.streaming` was added for this. The array is compared by value, so an inline literal doesn't draw every block again. The caret after an open fence is hidden while code is held. Images aren't in the list: a half-typed image already shows nothing, and a finished one loads once.

`virtualized` renders the same rows (footnote rule, fade, direction wrapper, block) as `FlatList` items keyed by block key, with the caret as the footer. Frozen blocks are the same objects, so only the last row draws again on an update. The example app's Long tab shows 20 copies of the rich sample this way.

`sanitizeSvg` (`utils/svg.util.ts`) also adds `viewBox="0 0 w h"` to a root that has a plain numeric `width` and `height` (or `px`) and no `viewBox`. Model-written SVG usually has no `viewBox`, and without one the drawing stays at its own size in the corner of a box sized to the block. The preview and SVG images both go through it.

An SVG that does not parse (`SvgXml` calls `onError` while rendering) switches the block to its code, with no Preview toggle, instead of an empty box, and `react-native-svg` logs nothing.
