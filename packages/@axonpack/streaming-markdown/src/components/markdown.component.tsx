/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

import { Fragment, useEffect, useMemo, useRef } from 'react';
import { FlatList, I18nManager, Linking, Platform, Text, useColorScheme, View } from 'react-native';

import {
  createStyles,
  DARK_PALETTE,
  LIGHT_PALETTE,
  mergeStyles,
  type MarkdownPalette,
  type MarkdownStyles,
} from '../constants/theme.const';
import type { BlockNode, Extension, InlinePlugin } from '../types/markdown.type';
import type { EmbedComponents, ImageResolver, Renderers } from '../types/render-env.type';
import { blockDirection, flipStyles } from '../utils/direction.util';
import { linkKind } from '../utils/link-kind.util';
import type { UrlUse } from '../utils/safe-url.util';
import { createParser } from '../utils/parse-blocks.util';
import { fadeLast } from '../utils/fade-tail.util';
import { useReduceMotion } from '../hooks/use-reduce-motion';
import { useSmoothText } from '../hooks/use-smooth-text';
import { Block } from './block.component';
import { FadeIn } from './fade-in.component';

export interface MarkdownProps {
  /** The markdown source. Pass the partial string as it streams in. */
  children?: string;
  /**
   * Blocks parsed already, with `parse` or `createParser` (on a server, in a worker, or cached).
   * Drawn as given, and `children` is ignored. Keep finished blocks as the same objects between
   * updates, as `createParser` does, so they are not drawn again.
   */
  blocks?: BlockNode[];
  /** False once the full document has arrived. Default true. */
  streaming?: boolean;
  /**
   * Syntax that is off by default: `underline` (`++u++`), `highlight` (`==mark==`), `spoiler`
   * (`||hidden||`), `superscript` (`x^2^`), `subscript` (`H~2~O`), `emoji` (`:rocket:`) and `typographer` (curly quotes, dashes).
   */
  extensions?: Extension[];
  /**
   * Your own inline syntax, such as `@mentions`: `{ name, pattern, render }`. Keep the array stable
   * (define it outside the component): a new one draws every block again.
   */
  plugins?: InlinePlugin[];
  /**
   * Your own components by tag name, such as `{ Chart, video: Video }`. A tag that opens a line
   * (`<Chart data="1,2" />`, or `<Note>` ... `</Note>` around markdown) draws the component. Its
   * attributes arrive as string props, minus `on*` and `style`, with any address through the URL
   * rules. Other names stay text.
   */
  components?: EmbedComponents;
  /** Show a caret at the end while text is still arriving. Default false. */
  cursor?: boolean;
  /** Light or dark palette. Defaults to the device setting. */
  colorScheme?: 'light' | 'dark';
  /** Replaces the colours of the chosen scheme. */
  palette?: Partial<MarkdownPalette>;
  /** Style overrides per element, merged over the theme. */
  styles?: MarkdownStyles;
  /** Highlight fenced code when `@axonpack/react-pretty-print` is installed. Default true. */
  highlight?: boolean;
  /**
   * Show a Copy button on code blocks. It calls `onCopy`, or copies with `expo-clipboard` when that
   * is installed. With neither, there is no button. Default false.
   */
  allowCopy?: boolean;
  /**
   * Draw a finished ```svg or ```xml fence that holds an `<svg>` as the picture, with a button to
   * switch to the code. Needs `react-native-svg`; without it, and while the fence is still open, it
   * stays code. The SVG is cleaned first (no script, style, foreignObject or event attributes, and
   * links through the URL rules). Default false.
   */
  allowSvgPreview?: boolean;
  /** Show a Wrap button on code blocks that wraps long lines instead of scrolling. Default false. */
  allowWrap?: boolean;
  /** Called with a code block's text when its Copy button is pressed, instead of the clipboard. */
  onCopy?: (code: string) => void;
  /** Relative image addresses are resolved against this. Without it they don't load. */
  baseUrl?: string;
  /**
   * The last say on every URL: links, images, and addresses in HTML and embedded components. Only
   * http and https (plus mailto and tel for links) reach it. Return false to drop one.
   */
  allowUrl?: (url: string, use: UrlUse) => boolean;
  /**
   * Called with each image's address as written, before the URL rules. Return the URL to load (or
   * `{ uri, headers }`), or undefined to fall back to the rules. May be async.
   */
  resolveImage?: ImageResolver;
  /** Sent with every image request, such as an auth header. */
  imageHeaders?: Record<string, string>;
  /**
   * Makes task boxes (`- [ ]`) pressable. Called with the item's source line (0-based) and the
   * new state, so the app can flip `[ ]` and `[x]` in its text.
   */
  onTaskToggle?: (line: number, checked: boolean) => void;
  /**
   * With the `frontmatter` extension, called with the YAML between the `---` lines at the top once
   * its closing line has arrived. The text is passed as written; parse it with any YAML library.
   */
  onFrontmatter?: (yaml: string) => void;
  /**
   * Draw any node yourself, by node type: `{ link: (node, { children }) => ... }`. Return undefined
   * to keep the built-in element, or call `renderDefault()` to wrap it.
   */
  renderers?: Renderers;
  /** Whether text can be selected. Default true. */
  selectable?: boolean;
  /** Called instead of Linking.openURL, so links can route in-app. */
  onLinkPress?: (href: string) => void;
  /** Called with a link's address when it is held down, for a menu of your own. */
  onLinkLongPress?: (href: string) => void;
  /** Whether text follows the system font size setting. Default true. */
  allowFontScaling?: boolean;
  /** The largest the system font size setting may scale text, such as 1.5. */
  maxFontSizeMultiplier?: number;
  /**
   * Text direction per block. `auto` picks right to left for a block whose first letter is Hebrew,
   * Arabic or similar, and left to right otherwise. Without it, blocks follow the app's layout.
   */
  direction?: 'auto' | 'ltr' | 'rtl';
  /**
   * Block kinds to show as a placeholder until they are complete, instead of growing line by line:
   * `code` until its closing fence, `table` until the text ends or another block follows it.
   */
  holdUntilDone?: ('code' | 'table')[];
  /**
   * Draws the blocks in a FlatList, so a very long text only draws what is on screen. The Markdown
   * then scrolls by itself, so don't put it inside a ScrollView.
   */
  virtualized?: boolean;
  /**
   * Fades each new block in as it arrives, over 250 ms or the given milliseconds. Off while the
   * system's Reduce Motion setting is on.
   */
  fadeIn?: boolean | number;
  /**
   * Shows the text a few words at a time at a steady pace, instead of in the bursts it arrives in.
   * `true` is 30 words a second, or give `{ rate }`. Each new word fades in over 600 ms, or give
   * `{ fade }` in milliseconds, or `false` for none. Fading is off while the system's Reduce Motion
   * setting is on; the words still arrive at the same pace. A backlog longer than a second is cleared in
   * about a second, so the text never falls far behind. Needs `children`; ignored with `blocks`.
   * Default off.
   */
  smooth?: boolean | { rate?: number; fade?: number | false };
  /**
   * Called once when `streaming` has turned false and everything is shown. With `smooth`, that is
   * after the last words have been paced out, which can be a moment after `streaming` changed.
   */
  onStreamingEnd?: () => void;
  /** Draws only the first this many blocks, for a preview. The parse still covers the whole text. */
  maxBlocks?: number;
  /** Cuts each paragraph, heading and cell at this many lines, with an ellipsis. */
  numberOfLines?: number;
}

export function Markdown({
  children,
  blocks: parsed,
  streaming = true,
  extensions,
  plugins,
  components,
  cursor = false,
  colorScheme,
  palette,
  styles: custom,
  highlight = true,
  allowCopy = false,
  allowWrap = false,
  allowSvgPreview = false,
  onCopy,
  onTaskToggle,
  baseUrl,
  allowUrl,
  resolveImage,
  imageHeaders,
  selectable = true,
  onLinkPress,
  onFrontmatter,
  renderers,
  onLinkLongPress,
  allowFontScaling,
  maxFontSizeMultiplier,
  numberOfLines,
  maxBlocks,
  direction,
  fadeIn,
  smooth,
  onStreamingEnd,
  holdUntilDone,
  virtualized,
}: MarkdownProps) {
  const device = useColorScheme();
  const scheme = colorScheme ?? (device === 'dark' ? 'dark' : 'light');
  const colors = useMemo(
    () => ({ ...(scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE), ...palette }),
    [scheme, palette]
  );
  const s = useMemo(() => mergeStyles(createStyles(colors), custom), [colors, custom]);
  // Paced text is parsed as still streaming until its last words are out, so no raw `**` shows.
  // With Reduce Motion on, words and blocks appear without fading.
  const reduceMotion = useReduceMotion();
  const fadeMs =
    reduceMotion || (typeof smooth === 'object' && smooth.fade === false)
      ? 0
      : (typeof smooth === 'object' && smooth.fade) || 600;
  const pace = useSmoothText(children ?? '', {
    enabled: !!smooth && !parsed,
    ended: !streaming,
    rate: (typeof smooth === 'object' && smooth.rate) || 30,
    fadeMs,
  });
  const live = streaming || !pace.done;
  const wasLive = useRef(false);
  useEffect(() => {
    if (live) wasLive.current = true;
    else if (wasLive.current) {
      wasLive.current = false;
      onStreamingEnd?.();
    }
    // The callback is read when the stream ends, not each time the app passes a new one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);
  // The parser remembers the last text, so each update re-parses only the last block.
  // A new parser only when the options change; the extensions are compared by value.
  const names = components ? Object.keys(components) : undefined;
  const config = [
    live,
    extensions?.join(','),
    plugins?.map((p) => `${p.name}:${p.pattern}`).join(','),
    names?.join(','),
  ].join('|');
  const parser = useRef<{ config: string; next: ReturnType<typeof createParser> }>(null);
  if (parser.current?.config !== config)
    parser.current = {
      config,
      next: createParser({ streaming: live, extensions, plugins, components: names }),
    };
  const result = useMemo(
    () => (parsed ? { blocks: parsed } : parser.current!.next(pace.text)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parsed, pace.text, config]
  );
  // Only the last block changes with the fade, so finished blocks stay the same objects.
  const { blocks } = useMemo(() => {
    const all = result.blocks;
    if (!pace.fades.length || !all.length) return { blocks: all };
    const faded = all.slice();
    faded[faded.length - 1] = fadeLast(all[all.length - 1], pace.fades, colors);
    return { blocks: faded };
  }, [result, pace.fades, colors]);
  const pending = 'pending' in result ? result.pending : undefined;

  const head = blocks[0]?.type === 'frontmatter' && !blocks[0].open ? blocks[0].value : undefined;
  useEffect(() => {
    if (head !== undefined) onFrontmatter?.(head);
    // Once per new frontmatter, not on every streamed character.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head]);

  // Images reload when this changes, so it only changes with its two inputs.
  const urlRules = useMemo(() => ({ baseUrl, allowUrl }), [baseUrl, allowUrl]);
  // Stable between updates, so the memoised blocks skip rendering when only the tail changed.
  const showCursor = cursor && live;
  // Compared by value, so an inline array doesn't draw every block again on each update.
  const holdKey = holdUntilDone?.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const hold = useMemo(() => holdUntilDone, [holdKey]);
  const textProps = useMemo(
    () => ({ allowFontScaling, maxFontSizeMultiplier, numberOfLines }),
    [allowFontScaling, maxFontSizeMultiplier, numberOfLines]
  );
  const env = useMemo(
    () => ({
      textProps,
      streaming: live,
      holdUntilDone: hold,
      s,
      palette: colors,
      selectable,
      showCursor,
      dark: scheme === 'dark',
      highlight,
      allowCopy,
      allowWrap,
      allowSvgPreview,
      onCopy,
      onTaskToggle,
      urlRules,
      resolveImage,
      imageHeaders,
      renderers,
      onLinkLongPress,
      plugins,
      components,
      openLink: (href: string) => {
        if (onLinkPress) onLinkPress(href);
        // Relative links are the app's own routes, so only the app's handler may act on them.
        else if (linkKind(href) === 'absolute') Linking.openURL(href.trim()).catch(() => {});
      },
    }),
    [
      textProps,
      live,
      hold,
      s,
      colors,
      selectable,
      showCursor,
      scheme,
      highlight,
      allowCopy,
      allowWrap,
      allowSvgPreview,
      onCopy,
      onTaskToggle,
      urlRules,
      resolveImage,
      imageHeaders,
      renderers,
      onLinkLongPress,
      plugins,
      components,
      onLinkPress,
    ]
  );

  // One env per direction, so the memoised blocks still see the same object on every update. The
  // web flips a block with its `dir` attribute alone; native gets a flipped style sheet.
  const flip = (d: 'ltr' | 'rtl') =>
    Platform.OS === 'web' || d === (I18nManager.isRTL ? 'rtl' : 'ltr')
      ? env
      : { ...env, s: flipStyles(env.s, d) };
  const dirEnv = useMemo(() => ({ ltr: flip('ltr'), rtl: flip('rtl') }), [env]);
  const dirOf = (b: BlockNode) => (direction === 'auto' ? blockDirection(b) : direction!);
  const drawBlock = (b: BlockNode, i: number) =>
    direction ? (
      <View {...({ dir: dirOf(b) } as object)}>
        <Block node={b} env={dirEnv[dirOf(b)]} isLast={i === blocks.length - 1} />
      </View>
    ) : (
      <Block node={b} env={env} isLast={i === blocks.length - 1} />
    );
  // Blocks already there on the first render show at once; only later ones fade in.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const shown = maxBlocks === undefined ? blocks : blocks.slice(0, maxBlocks);
  const item = (b: BlockNode, i: number) => (
    <>
      {/* A line above a run of footnotes, so they don't read as one more numbered list. */}
      {b.type === 'footnote' && blocks[i - 1]?.type !== 'footnote' ? (
        <View style={s.footnotesRule} accessible accessibilityLabel="Footnotes" />
      ) : null}
      {fadeIn && !reduceMotion ? (
        <FadeIn ms={fadeIn === true ? 250 : fadeIn} skip={!mounted.current}>
          {drawBlock(b, i)}
        </FadeIn>
      ) : (
        drawBlock(b, i)
      )}
    </>
  );
  // The caret can't sit inline after a code block.
  const caret =
    showCursor &&
    pending === 'codeBlock' &&
    !hold?.includes('code') &&
    shown.length === blocks.length ? (
      <Text
        {...env.textProps}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={[s.text, s.cursor]}>
        ▋
      </Text>
    ) : null;

  if (virtualized)
    return (
      <FlatList
        style={s.body}
        data={shown}
        keyExtractor={(b) => b.key}
        renderItem={({ item: b, index }) => item(b, index)}
        // Finished blocks are the same objects, so only the last row draws again on an update.
        extraData={env}
        ListFooterComponent={caret ?? undefined}
      />
    );
  return (
    <View style={s.body}>
      {shown.map((b, i) => (
        <Fragment key={b.key}>{item(b, i)}</Fragment>
      ))}
      {caret}
    </View>
  );
}
