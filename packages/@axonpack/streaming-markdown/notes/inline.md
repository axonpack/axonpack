# Inline text

- [x] Bold, italic, both together, and strikethrough
- [x] Inline code, including spans that contain backticks
- [x] Links, `<https://...>` links and bare `https://` URLs
- [x] Backslash escapes and common HTML entities
- [ ] Images, reference links, inline math, underline

In a finished block, or once `streaming` is `false`, an opening delimiter with no closer is plain text. In the last block while streaming it is healed: `**bo` is bold `bo`, a lone marker typed at the very end (`**bold*`) is hidden, `[label](http` and `[label` show the label and never a link, `![alt](http` shows nothing, and a URL touching the end stays text until more arrives. Our own rules, written for this package. A `*` followed by a space doesn't open emphasis (`2 * 3 * 4`), and `_` inside a word is left alone (`snake_case`).

A single newline inside a paragraph is a line break. CommonMark would make it a space, but chat replies use it on purpose, so there is no option to turn it off.
