// Every phase-1 feature in one document.
export const FEATURES = `# Heading one
## Heading two
### Heading three

Setext heading
==============

A paragraph with **bold**, *italic*, ***both***, ~~strikethrough~~ and \`inline code\`.
A single newline is a line break.
A [link](https://axonpack.dev) and a bare https://axonpack.dev/docs/ URL, or <https://example.com>.

Escapes: \\*not italic\\* and entities: &copy; &amp; &mdash; &lt;tag&gt;. A price: 2 * 3 * 4 and snake_case_name stay plain.

---

> A quote
> > and a nested quote

- Bullet one
  - Nested bullet
    - Deeper bullet
- Bullet two

3. Starts at three
4. Then four
   1. Nested numbered
   2. Second nested

A numbered list with a code block inside a step:

1. Run the command:

   \`\`\`sh
   bun install

   bun run build
   \`\`\`
2. Done

\`\`\`ts
const answer: number = 42; // a very long line that scrolls sideways instead of wrapping around the box
\`\`\`

    indented code block

Highlighted fences, an alias (\`py\`) and an unknown language:

\`\`\`py
def greet(name):
    return f"hello {name}"  # a comment
\`\`\`

\`\`\`klingon
qapla' stays plain
\`\`\`
`;

// What a language model might send, cut into chunks to show streaming.
export const REPLY = `## Three ideas

Here are **three ideas** for the weekend:

1. **Hike** the *north trail*. Bring [a map](https://axonpack.dev/map) and \`water\`.
2. **Cook** something new
   - try a ~~boring~~ spicy curry
   - invite a friend
3. **Read** for an hour

Run this to start:

\`\`\`bash
echo "have fun"
\`\`\`

Enjoy!`;

// The phase 4 to 7 features, shown under FEATURES and streamed by "Stream rich".
export const RICH = `## Tables

| Left | Centre | Right |
| :--- | :----: | ----: |
| **bold** | \`code\` | 1.50 |
| a much longer cell that scrolls | x | 200 |

## Task list

- [x] Tables
- [ ] Task lists, tap a box
  - [ ] nested task

## Images

![A dog on a wooden floor](https://picsum.photos/id/237/600/400 "a dog")

A relative address, resolved with \`baseUrl\`: ![relative](id/29/400/200)

A set size: ![square](https://picsum.photos/id/10/64/64 =32x32) and a blocked \`data:\` image shows its alt text: ![blocked image](data:image/png;base64,AAAA)

An SVG, drawn with react-native-svg when it is installed:

![React logo](https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg =120x)

## References and footnotes

Read [the docs][docs], or just [docs]. Markdown came from John Gruber[^1], and footnotes from
Markdown Extra[^extra].

[docs]: https://axonpack.dev/docs/streaming-markdown/ "The docs"

[^1]: In 2004.
[^extra]: A footnote can run on
  over more than one line.

## Callouts

> [!NOTE]
> Useful to know.

> [!TIP]
> A better way.

> [!IMPORTANT]
> Needed to succeed.

> [!WARNING]
> Needs attention **now**.

> [!CAUTION]
> Could go wrong.

## Extensions

++Underlined++, ==highlighted==, a spoiler: ||tap to read||, x^2^, H~2~O and e^iπ^.

Emoji shortcodes: :rocket: :tada: :+1: :white_check_mark:

"Smart quotes" -- it's done... --- (c) 2026 (tm)

## Mentions and tags

Thanks @ada for the review. Tracked in #release and #docs.

## Your own component

<Badge label="Shipped in 1.0" />

## SVG preview

\`\`\`svg
<svg viewBox="0 0 120 60"><rect width="120" height="60" rx="12" fill="#1F6FEB"/><circle cx="30" cy="30" r="14" fill="#fff"/></svg>
\`\`\`

Without a viewBox, a plain width and height scale to the block:

\`\`\`svg
<svg width="120" height="60"><rect width="120" height="60" rx="12" fill="#2DA44E"/><circle cx="30" cy="30" r="14" fill="#fff"/></svg>
\`\`\`

One that does not parse stays code:

\`\`\`svg
<svg view box="0 0 120 60"><rect width="120" height="60"/></svg>
\`\`\`

## Math

Euler's identity $e^{i\\pi} + 1 = 0$, and a price of $5 stays a price.

$$
\\int_0^1 x^2\\,dx = \\frac{1}{3}
$$

## Definition list

Latency
: The time until the first token arrives.

Throughput
: Tokens per second once the reply is flowing.

## HTML

Press <kbd>Cmd</kbd> + <kbd>K</kbd>, then H<sub>2</sub>O and E = mc<sup>2</sup>.<br>A <mark>marked</mark> word and <u>underlined</u> one.

<details>
<summary>Why is the sky blue?</summary>

Shorter wavelengths **scatter** more in the air.
</details>
`;

// Every extension, so the example shows all of them.
export const EXTENSIONS = [
  'underline',
  'highlight',
  'spoiler',
  'superscript',
  'subscript',
  'emoji',
  'typographer',
  'definitionList',
  'frontmatter',
  'html',
  'math',
] as const;

// Fixed texts for the stream tab, picked with ?demo=<key>.
export const DEMOS: Record<string, string> = {
  bold: 'This is **bo',
  link: 'Read *the [docs](http',
  image: 'Here it is: ![pic](http',
  code: '\`\`\`ts\nconst answer: number = 42; // a very long line that scrolls sideways instead of wrapping\nreturn answer;\n\`\`\`\n\n\`\`\`py\ndef hi(n):\n    return n\n\`\`\`',
  fence: 'Run:\n\n\`\`\`ts\nconst x = 1;',
  table: '| Name | Score |\n| :-- | --: |\n| Ada | 10 |\n| Bob | **2',
  'table-head': '| Name | Score |\n| :-',
  tasks: '- [x] done\n- [ ] tap me\n- [ ] still typ',
  unsafe:
    'Safe <b onclick="window.__pwned=1">bold</b><script>window.__pwned=2</script> and <a href="javascript:window.__pwned=3">a link</a> <img src="x" onerror="window.__pwned=4" alt="img"><style>*{color:red}</style> end',
};

// The scripted answer for the Chat screen: a heading, bold text, a list, code and a table.
export const CHAT_REPLY = `## Pick by what you store

**Settings** and flags are small, so \`AsyncStorage\` is enough. For anything read often, use:

- **MMKV** for hot paths
- **SecureStore** for tokens
- **SQLite** for lists you query

\`\`\`ts
import { MMKV } from 'react-native-mmkv';
const store = new MMKV();
store.set('theme', 'light');
\`\`\`

| Store | Sync | Good for |
| :-- | :-: | :-- |
| MMKV | **Yes** | Hot paths |
| SecureStore | No | Secrets |`;
