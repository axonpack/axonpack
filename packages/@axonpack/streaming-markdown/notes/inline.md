# Inline text

- [x] Bold, italic, both together, and strikethrough
- [x] Inline code, including spans that contain backticks
- [x] Links, `<https://...>` links and bare `https://` URLs
- [x] Backslash escapes and common HTML entities
- [x] Images, with a size, a base URL, headers, a resolver and an allowlist
- [x] Reference links and images (`[text][id]`, `[text][]`, `[id]`), footnote marks
- [x] Safe HTML subset (`html` extension, `utils/parse-html.util.ts`): an allowlist of tags mapped to the nodes markdown already makes, so no new renderer exists for HTML. Only seven attributes are read, script, style and comments are dropped whole, and links and images still go through `safeUrl` when drawn. A tag that is never closed runs to the end of the block, as in a browser, so a block looks the same while it streams and after
- [x] Opt-in extensions: underline, highlight, spoiler, superscript, subscript, emoji shortcodes, typographer
- [ ] Inline math

In a finished block, or once `streaming` is `false`, an opening delimiter with no closer is plain text. In the last block while streaming it is healed: `**bo` is bold `bo`, a lone marker typed at the very end (`**bold*`) is hidden, `[label](http` and `[label` show the label and never a link, `![alt](http` shows nothing, and a URL touching the end stays text until more arrives. Our own rules, written for this package. A `*` followed by a space doesn't open emphasis (`2 * 3 * 4`), and `_` inside a word is left alone (`snake_case`).

A single newline inside a paragraph is a line break. CommonMark would make it a space, but chat replies use it on purpose, so there is no option to turn it off.

Every URL goes through `utils/safe-url.util.ts`: links, images, and (later) addresses in HTML tags and embedded components share it. Images and embeds need http or https, a relative one needs `baseUrl`, and `allowUrl` gets the last say. A paragraph with images is split into text runs and image blocks (`components/paragraph.component.tsx`), because an image can't take its own size inside a `Text`. The image measures its column and sets a plain width and height: Yoga sizes `aspectRatio` from the width before `maxWidth` clamps it, which left a gap under wide images on iOS. react-native-web's `onLoad` carries no size, so the size comes from `Image.getSize` there. An address ending in `.svg` is fetched as text and drawn with `react-native-svg` (an optional peer, `utils/svg.util.ts`, the same try/catch `require` as the highlighter) at its `viewBox` ratio; without the package it is a link.

Link definitions can come after the links that use them, so `utils/parse-refs.util.ts` reads every definition in the whole text on each parse (skipping code fences). `createParser` re-parses from the top when the set of definitions changes, since a new one can turn text anywhere above it into a link. A half-typed `[label][id` shows its label while streaming.

Extensions are opt-in (`extensions` prop and `ParseOptions.extensions`) because `==`, `^` and `~` show up in plain text. They reuse the emphasis delimiter table: each entry names the extension that turns it on. A lone `^` or `~` is never healed while streaming, so `2^n` doesn't flash as superscript. React Native can't shift a run's baseline, so `x^2^` uses the Unicode superscript characters when they all exist (`utils/script-text.util.ts`) and a smaller font otherwise. Emoji shortcodes come from a list of about 200 common names in `constants/emoji.const.ts`, not the full set, which would add tens of kilobytes. The typographer swaps dashes and symbols when a text run is flushed, and quotes in the walk, where the character before is known, so a quote right after `**bold**` still closes.
