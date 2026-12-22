/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

import { useMemo, useRef } from 'react';
import { Linking, Text, useColorScheme, View } from 'react-native';

import {
  createStyles,
  DARK_PALETTE,
  LIGHT_PALETTE,
  mergeStyles,
  type MarkdownPalette,
  type MarkdownStyles,
} from '../constants/theme.const';
import { linkKind } from '../utils/link-kind.util';
import { createParser } from '../utils/parse-blocks.util';
import { Block } from './block.component';

export interface MarkdownProps {
  /** The markdown source. Pass the partial string as it streams in. */
  children: string;
  /** False once the full document has arrived. Default true. */
  streaming?: boolean;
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
  /** Called with a code block's text when its Copy button is pressed, instead of the clipboard. */
  onCopy?: (code: string) => void;
  /**
   * Makes task boxes (`- [ ]`) pressable. Called with the item's source line (0-based) and the
   * new state, so the app can flip `[ ]` and `[x]` in its text.
   */
  onTaskToggle?: (line: number, checked: boolean) => void;
  /** Whether text can be selected. Default true. */
  selectable?: boolean;
  /** Called instead of Linking.openURL, so links can route in-app. */
  onLinkPress?: (href: string) => void;
}

export function Markdown({
  children,
  streaming = true,
  cursor = false,
  colorScheme,
  palette,
  styles: custom,
  highlight = true,
  allowCopy = false,
  onCopy,
  onTaskToggle,
  selectable = true,
  onLinkPress,
}: MarkdownProps) {
  const device = useColorScheme();
  const scheme = colorScheme ?? (device === 'dark' ? 'dark' : 'light');
  const s = useMemo(
    () =>
      mergeStyles(
        createStyles({ ...(scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE), ...palette }),
        custom
      ),
    [scheme, palette, custom]
  );
  // The parser remembers the last text, so each update re-parses only the last block.
  const parser = useRef<{ streaming: boolean; next: ReturnType<typeof createParser> }>(null);
  if (parser.current?.streaming !== streaming)
    parser.current = { streaming, next: createParser({ streaming }) };
  const { blocks, pending } = useMemo(
    () => parser.current!.next(children ?? ''),
    [children, streaming]
  );

  // Stable between updates, so the memoised blocks skip rendering when only the tail changed.
  const showCursor = cursor && streaming;
  const env = useMemo(
    () => ({
      s,
      selectable,
      showCursor,
      dark: scheme === 'dark',
      highlight,
      allowCopy,
      onCopy,
      onTaskToggle,
      openLink: (href: string) => {
        if (onLinkPress) onLinkPress(href);
        // Relative links are the app's own routes, so only the app's handler may act on them.
        else if (linkKind(href) === 'absolute') Linking.openURL(href.trim()).catch(() => {});
      },
    }),
    [s, selectable, showCursor, scheme, highlight, allowCopy, onCopy, onTaskToggle, onLinkPress]
  );

  return (
    <View style={s.body}>
      {blocks.map((b, i) => (
        <Block key={b.key} node={b} env={env} isLast={i === blocks.length - 1} />
      ))}
      {/* The caret can't sit inline after a code block. */}
      {showCursor && pending === 'codeBlock' ? <Text style={[s.text, s.cursor]}>▋</Text> : null}
    </View>
  );
}
