// Chat-style replies for the docs screenshots. Open one with
// streamingmarkdownexample://?shot=<key>&scheme=dark&cut=<characters> (cut stops it mid-stream).
export const SHOTS: Record<string, { prompt: string; reply: string }> = {
  streaming: {
    prompt: 'How do I make my app start faster?',
    reply: `Most of the start time goes to **three things**, in this order:

1. **The JS bundle.** Turn on Hermes bytecode and drop unused imports. A smaller bundle parses faster.
2. **The first screen.** Render a light shell first, then load the heavy parts with \`React.lazy\`.
3. **Native setup.** Defer analytics and crash reporting until after the first frame.

Measure before you change anything:

\`\`\`ts
const start = performance.now();
await loadInitialData();
console.log(\`first data in \${performance.now() - start} ms\`);
\`\`\`

If the first screen still feels slow, check the [startup guide](https://reactnative.dev/docs/performance) for *more* ideas.`,
  },
  code: {
    prompt: 'Write a debounce hook in TypeScript.',
    reply: `Here is a small hook that waits until the value stops changing:

\`\`\`tsx
import { useEffect, useState } from 'react';

export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
\`\`\`

Use it for a search box, so you query once the user pauses:

\`\`\`tsx
const query = useDebounced(text, 400);
\`\`\``,
  },
  tables: {
    prompt: 'Compare the three storage options.',
    reply: `Here is how they compare for a typical app:

| Store | Sync | Encrypted | Good for |
| :-- | :-: | :-: | :-- |
| AsyncStorage | No | No | Settings |
| MMKV | **Yes** | Optional | Hot paths |
| SecureStore | No | **Yes** | Secrets |

For most apps, start with **AsyncStorage** and move hot keys to MMKV when a profile says so.`,
  },
  tasks: {
    prompt: 'What is left before the release?',
    reply: `Here is the release checklist as it stands:

- [x] Bump the version and write the changelog
- [x] Run the end-to-end tests on iOS and Android
- [ ] Update the screenshots in the store listing
- [ ] Submit for review
  - [x] Privacy answers
  - [ ] Export compliance

Two items left. Tap a box when it is done.`,
  },
  images: {
    prompt: 'Show me a photo of a dog.',
    reply: `Here is one from the sample library:

![A black puppy on a wooden floor](https://picsum.photos/id/237/1200/800)

Black Labradors are among the most popular breeds. They are friendly, easy to train and **love water**.`,
  },
  footnotes: {
    prompt: 'Who invented Markdown?',
    reply: `Markdown was created by **John Gruber** in 2004, with help from Aaron Swartz[^1]. The goal was a format that reads well as plain text[^2].

Footnotes came later, from [Markdown Extra][extra], and GitHub added them to its own flavour in 2021.

[extra]: https://michelf.ca/projects/php-markdown/extra/

[^1]: Swartz wrote the html2text tool that helped shape the syntax.
[^2]: "Publishable as-is, as plain text" was the stated aim.`,
  },
  callouts: {
    prompt: 'Can I delete the ios folder?',
    reply: `Yes, if you use Continuous Native Generation. Expo rebuilds it from your config.

> [!TIP]
> Run \`npx expo prebuild --clean\` to regenerate it from scratch.

> [!WARNING]
> Any change made **by hand** inside \`ios/\` is lost. Move it into a config plugin first.

> [!NOTE]
> The folder is in \`.gitignore\` by default in new projects.`,
  },
  html: {
    prompt: 'How do I open the command palette?',
    reply: `Press <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> on macOS, or <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> on Windows and Linux.

<details open>
<summary>Can I change the shortcut?</summary>

Yes. Open **Keyboard Shortcuts**, search for *Show All Commands*, and press the new keys.
</details>

<details>
<summary>It does nothing when I press it</summary>

Another app may own the shortcut.
</details>`,
  },
  svg: {
    prompt: 'Draw a simple logo for a weather app.',
    reply: `Here is a sun behind a cloud, as SVG:

\`\`\`svg
<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">
  <circle cx="150" cy="62" r="34" fill="#FDB813"/>
  <g stroke="#FDB813" stroke-width="6" stroke-linecap="round">
    <line x1="150" y1="10" x2="150" y2="20"/>
    <line x1="196" y1="62" x2="206" y2="62"/>
    <line x1="183" y1="29" x2="190" y2="22"/>
  </g>
  <path d="M60 130h110a30 30 0 0 0 0-60 42 42 0 0 0-80-8 34 34 0 0 0-30 68z" fill="#E8EEF7" stroke="#8FA6C8" stroke-width="4"/>
</svg>
\`\`\`

Tap **Code** to see the source. The shapes are plain circles and one path, so it scales to any size.`,
  },
  math: {
    prompt: 'What is the quadratic formula?',
    reply: String.raw`For $ax^2 + bx + c = 0$ with $a \ne 0$, the two roots are:

$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$

The part under the root, $\Delta = b^2 - 4ac$, tells you how many real roots there are:

- $\Delta > 0$: two real roots
- $\Delta = 0$: one repeated root
- $\Delta < 0$: two complex roots`,
  },
  rtl: {
    prompt: 'Say hello in Arabic and Hebrew.',
    reply: `Here are both, each in its own direction:

**بالعربية:** مرحبا! كيف حالك اليوم؟

- صباح الخير
- مساء الخير

**בעברית:** שלום! מה שלומך היום?

1. בוקר טוב
2. ערב טוב

> שימו לב: כל פסקה מקבלת את הכיוון של האות הראשונה שלה.

English stays left to right.`,
  },
  definitions: {
    prompt: 'Explain the streaming terms.',
    reply: `A few words you will see in the logs:

Time to first token
: How long the model takes before the first piece of the reply arrives.

Throughput
: Tokens per second once the reply is flowing.

Healing
: Closing an unfinished \`**\` or link while the text is still arriving, so raw markers never show.`,
  },
};
