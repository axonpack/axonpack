/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

import { useMemo } from 'react';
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
import { parse } from '../utils/parse-blocks.util';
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
  const { blocks, pending } = useMemo(
    () => parse(children ?? '', { streaming }),
    [children, streaming]
  );

  const env = {
    s,
    selectable,
    showCursor: cursor && streaming,
    openLink: (href: string) => {
      if (onLinkPress) onLinkPress(href);
      // Relative links are the app's own routes, so only the app's handler may act on them.
      else if (linkKind(href) === 'absolute') Linking.openURL(href.trim()).catch(() => {});
    },
  };

  return (
    <View style={s.body}>
      {blocks.map((b, i) => (
        <Block key={b.key} node={b} env={env} isLast={i === blocks.length - 1} />
      ))}
      {/* The caret can't sit inline after a code block. */}
      {env.showCursor && pending === 'codeBlock' ? <Text style={[s.text, s.cursor]}>▋</Text> : null}
    </View>
  );
}
