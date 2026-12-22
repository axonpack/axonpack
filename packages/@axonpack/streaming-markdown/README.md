# @axonpack/streaming-markdown

Markdown for React Native and Expo, built for text that is still streaming in, such as a chat reply from a language model. It is plain TypeScript. There is no native code, so it runs in Expo Go, on iOS, Android and web, and needs no rebuild.

<table>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/streaming-markdown/docs/screenshots/streaming.png" width="260" alt="A chat reply half streamed in, with the cursor at the end" /></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/streaming-markdown/docs/screenshots/code-dark.png" width="260" alt="Highlighted TypeScript with Wrap and Copy buttons, in the dark palette" /></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/streaming-markdown/docs/screenshots/tables.png" width="260" alt="A table with bold cells and aligned columns" /></td>
  </tr>
  <tr>
    <td>Unfinished bold, links and code fences look right while the reply arrives.</td>
    <td>Code colours from react-pretty-print, with Copy and Wrap.</td>
    <td>Tables, task lists, images, footnotes and callouts.</td>
  </tr>
</table>

See [notes/](./notes/README.md) for what is done.

## Getting started

```sh
npm install @axonpack/streaming-markdown
# or: bun add @axonpack/streaming-markdown
```

React 18 or newer and React Native 0.72 or newer are peer dependencies.

## Usage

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
| `holdUntilDone`                | none           | `['code', 'table']` shows a placeholder until each is complete                                                                                                     |
| `virtualized`                  | `false`        | Draws the blocks in a `FlatList`, for very long texts. It scrolls by itself                                                                                        |
| `direction`                    | none           | `'auto'` gives each block the direction of its first letter, so Arabic and Hebrew read right to left. `'ltr'` or `'rtl'` sets one for all                          |
| `components`                   | none           | Your own components by tag name, such as `<Chart />`                                                                                                               |
| `plugins`                      | none           | Your own inline syntax, such as `@mentions`                                                                                                                        |
| `renderers`                    | none           | Draw any node type yourself                                                                                                                                        |
| `onFrontmatter`                | none           | Gets the YAML at the top of the text (`frontmatter` extension); it is never drawn                                                                                  |

Also exported: `parse`, `createParser`, `parseInline`, `blockSource` (a block's markdown, for copy as markdown), `LIGHT_PALETTE`, `DARK_PALETTE` and the node types.

## Notes

## Code highlighting

Install `@axonpack/react-pretty-print` and fenced code is coloured (`highlight={false}` turns it off). Without it code renders plain, with no error and no log.

Design and status per area live in [notes/](./notes/README.md). Third-party code is listed in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

## License

MIT
