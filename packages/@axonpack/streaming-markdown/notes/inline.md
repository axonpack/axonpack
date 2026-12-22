# Inline text

- [x] Bold, italic, both together, and strikethrough
- [x] Inline code, including spans that contain backticks
- [x] Links, `<https://...>` links and bare `https://` URLs
- [x] Backslash escapes and common HTML entities
- [ ] Images, reference links, inline math, underline

An opening delimiter with no closer is plain text, so a half-streamed `**bo` doesn't turn bold and back. A `*` followed by a space doesn't open emphasis (`2 * 3 * 4`), and `_` inside a word is left alone (`snake_case`).

A single newline inside a paragraph is a line break. CommonMark would make it a space, but chat replies use it on purpose, so there is no option to turn it off.
