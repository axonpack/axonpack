# Blocks

- [x] Paragraphs and hard line breaks
- [x] Headings with `#` and with `===` or `---` underlines
- [x] Horizontal rules
- [x] Block quotes, nested
- [x] Bullet and numbered lists, nested, with the start number kept
- [x] Fenced and indented code blocks, shown in a sideways scroller
- [ ] Task lists, tables, images
- [ ] Code highlighting, language label and copy button
- [ ] Math, HTML blocks, footnotes, callouts

A block's key comes from the line it starts on, so it keeps its identity as text arrives below it. A nested list works with two or three spaces of indent, because model output is rarely exact about it. An unclosed code fence renders as code at once, since holding it back would restyle the whole snippet when the closing fence lands.

Not planned: native rendering, which would break Expo Go and web.
