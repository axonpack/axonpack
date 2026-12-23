<div align="center">

<img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/expo-devtools/docs/logo.png" width="88" alt="Axonpack" />

# @axonpack/streaming-markdown

**Markdown for React Native and Expo, made for text that is still streaming in.**

Pass a chat reply from a language model as it arrives. Unfinished bold, links and code fences look
right at every step, and only the last block is parsed again. Plain TypeScript with no native code,
so it runs in Expo Go, on iOS, Android and the web.

**[Documentation](https://axonpack.dev/docs/streaming-markdown)** · [Quick start](https://axonpack.dev/docs/streaming-markdown/quick-start) · [Reference](https://axonpack.dev/docs/streaming-markdown/reference) · [Changelog](https://axonpack.dev/docs/streaming-markdown/changelog)

[![npm version](https://img.shields.io/npm/v/@axonpack/streaming-markdown.svg)](https://www.npmjs.com/package/@axonpack/streaming-markdown)
[![npm downloads](https://img.shields.io/npm/dm/@axonpack/streaming-markdown.svg)](https://www.npmjs.com/package/@axonpack/streaming-markdown)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/axonpack/axonpack/blob/main/LICENSE)

<table>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/streaming-markdown/docs/screenshots/smooth-streaming.gif" width="260" alt="A chat reply streaming in word by word: a heading, bold text, a list, a code block and a table" /></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/streaming-markdown/docs/screenshots/code-dark.png" width="260" alt="Highlighted TypeScript with Wrap and Copy buttons, in the dark palette" /></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/streaming-markdown/docs/screenshots/tables.png" width="260" alt="A table with bold cells and aligned columns" /></td>
  </tr>
  <tr>
    <td>The reply arrives word by word with `smooth`, and unfinished bold, links and code fences look right.</td>
    <td>Code colours from react-pretty-print, with Copy and Wrap.</td>
    <td>Tables, task lists, images, footnotes and callouts.</td>
  </tr>
</table>

</div>

## Installation

```sh
npx expo install @axonpack/streaming-markdown
```

React 18 or newer and React Native 0.72 or newer are peer dependencies. It is built and tested on
Expo SDK 58 (React Native 0.88, React 19.3); older versions aren't tested. Three optional packages add
features when installed: `@axonpack/react-pretty-print` colours code, `expo-clipboard` backs the Copy
button, and `react-native-svg` draws SVG images.

## Setup

```tsx
import { Markdown } from '@axonpack/streaming-markdown';

const Message = ({ text, isStreaming }: { text: string; isStreaming: boolean }) => (
  <Markdown streaming={isStreaming} onLinkPress={(href) => router.push(href)}>
    {text}
  </Markdown>
);
```

Pass the whole text received so far on every render. In the last block, an unclosed `**`, `*`, `~~` or `` ` `` styles the text to the end of the block, and a half-typed link shows its label, so raw markers never flash. Only the last block is parsed again on each update.

| Prop                           | Default        | What it does                                                                                                                                                       |
| ------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`                     | none           | The markdown source                                                                                                                                                |
| `blocks`                       | none           | Blocks from `parse`, drawn instead of `children`                                                                                                                   |
| `highlight`                    | `true`         | Colour code when `@axonpack/react-pretty-print` is installed                                                                                                       |
| `allowSvgPreview`              | `false`        | Draws a finished svg fence as the picture                                                                                                                          |
| `allowWrap`                    | `false`        | Adds a Wrap button to code blocks, for long lines                                                                                                                  |
| `allowCopy`                    | `false`        | Adds a Copy button to code blocks. Copies with `expo-clipboard` if installed                                                                                       |
| `onCopy`                       | none           | Called with the code instead of the clipboard                                                                                                                      |
| `onTaskToggle`                 | none           | Makes task boxes pressable; gets the source line and new state                                                                                                     |
| `baseUrl`                      | none           | Resolves relative image addresses                                                                                                                                  |
| `resolveImage`, `imageHeaders` | none           | Load images your own way, or with headers                                                                                                                          |
| `allowUrl`                     | none           | The last say on every link and image URL                                                                                                                           |
| `extensions`                   | none           | Turns on `++underline++`, `==highlight==`, `\|\|spoiler\|\|`, `x^2^`, `H~2~O`, `:emoji:`, smart quotes, definition lists, frontmatter, a safe HTML subset and math |
| `streaming`                    | `true`         | Treat the text as unfinished. Set `false` for a full text                                                                                                          |
| `cursor`                       | `false`        | Show a caret at the end while streaming                                                                                                                            |
| `colorScheme`                  | device setting | `'light'` or `'dark'`                                                                                                                                              |
| `palette`                      | none           | Replaces colours of the chosen scheme                                                                                                                              |
| `styles`                       | none           | Per-element style overrides, merged over the theme                                                                                                                 |
| `selectable`                   | `true`         | Whether text can be selected                                                                                                                                       |
| `onLinkPress`                  | `Linking`      | Called with the href instead of opening it                                                                                                                         |
| `onLinkLongPress`              | none           | Called when a link is held down. A paragraph or heading with a link then can't be selected                                                                         |
| `allowFontScaling`             | `true`         | Whether text follows the system font size setting                                                                                                                  |
| `maxFontSizeMultiplier`        | none           | The most the system setting may scale text, such as `1.5`                                                                                                          |
| `numberOfLines`                | none           | Cuts each paragraph, heading and cell at this many lines, with an ellipsis                                                                                         |
| `maxBlocks`                    | none           | Draws only the first this many blocks, for a preview                                                                                                               |
| `fadeIn`                       | `false`        | Fades each new block in as it arrives (250 ms, or a number of milliseconds)                                                                                        |
| `smooth`                       | `false`        | Shows the text a few words at a time at a steady pace (30 words a second, or `{ rate }`), and fades each new word in over 600 ms (`{ fade }`, or `false`)          |
| `onStreamingEnd`               | none           | Called once when `streaming` is false and every word is shown                                                                                                      |
| `holdUntilDone`                | none           | `['code', 'table']` shows a placeholder until each is complete                                                                                                     |
| `virtualized`                  | `false`        | Draws the blocks in a `FlatList`, for very long texts. It scrolls by itself                                                                                        |
| `direction`                    | none           | `'auto'` gives each block the direction of its first letter, so Arabic and Hebrew read right to left. `'ltr'` or `'rtl'` sets one for all                          |
| `components`                   | none           | Your own components by tag name, such as `<Chart />`                                                                                                               |
| `plugins`                      | none           | Your own inline syntax, such as `@mentions`                                                                                                                        |
| `renderers`                    | none           | Draw any node type yourself                                                                                                                                        |
| `onFrontmatter`                | none           | Gets the YAML at the top of the text (`frontmatter` extension); it is never drawn                                                                                  |

Also exported: `parse`, `createParser`, `parseInline`, `blockSource` (a block's markdown, for copy as markdown), `LIGHT_PALETTE`, `DARK_PALETTE` and the node types.

## Documentation

Everything else is on the docs site.

| Page                                                                              | What is on it                                                                 |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [Quick start](https://axonpack.dev/docs/streaming-markdown/quick-start)           | A finished message, a reply that is arriving, and links that open in your app |
| [Syntax](https://axonpack.dev/docs/streaming-markdown/syntax)                     | Every block and inline form, the opt-in extensions, HTML and math             |
| [Streaming](https://axonpack.dev/docs/streaming-markdown/streaming)               | How unfinished text is drawn, placeholders, fading in and very long texts     |
| [Code](https://axonpack.dev/docs/streaming-markdown/code)                         | Syntax colours, the Copy and Wrap buttons and SVG preview                     |
| [Links and images](https://axonpack.dev/docs/streaming-markdown/links)            | The URL rules, `onLinkPress`, image loading and SVG images                    |
| [Theming](https://axonpack.dev/docs/streaming-markdown/theming)                   | Colours, styles per element, text size, right-to-left text and screen readers |
| [Custom rendering](https://axonpack.dev/docs/streaming-markdown/custom-rendering) | Your own renderers, inline syntax and components, KaTeX and copy as markdown  |
| [Reference](https://axonpack.dev/docs/streaming-markdown/reference)               | Every prop, function, style key and node type                                 |
| [Changelog](https://axonpack.dev/docs/streaming-markdown/changelog)               | Every published release, also in [`CHANGELOG.md`](./CHANGELOG.md)             |

## Example app

`example/` is an Expo app with three tabs and a light and dark switch. Features shows every block and
extension in one document, Stream plays sample replies one chunk at a time, and Long shows a very long
text with `virtualized`. Deep links such as `streamingmarkdownexample://?tab=stream&demo=reply`
open a screen directly.

```sh
cd example
bun run start   # Expo Go
bun run web
```

## What's built, and what isn't

Design and status per area live in [notes/](./notes/README.md). Third-party code is listed in
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

## License

MIT
