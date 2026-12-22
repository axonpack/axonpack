---
"@axonpack/streaming-markdown": minor
---

- **New package**: a markdown component for React Native and Expo that is made for text still streaming in. Paragraphs, headings, nested lists, quotes, code blocks, bold, italic, strikethrough, inline code, links and autolinks, with light and dark colours, selectable text and screen reader roles. An unclosed `**` or `[` stays plain text until its closer arrives
- **Streaming**: only the last block is parsed again on each update (3.3 ms to 0.18 ms for a 56 KB reply), and finished blocks are not rendered again. An unclosed `**`, `*`, `~~` or backtick styles the rest of the last block, a half-typed link shows its label and a half-typed image shows nothing.
