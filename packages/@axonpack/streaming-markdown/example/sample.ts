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
