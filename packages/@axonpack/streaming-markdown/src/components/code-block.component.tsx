import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { RenderEnv } from '../types/render-env.type';
import { copyToClipboard } from '../utils/clipboard.util';
import { fenceLanguage, highlighter } from '../utils/highlighter.util';
import { SvgXml } from '../utils/svg.util';
import { SvgPreview } from './svg-preview.component';

interface CodeBlockProps {
  lang?: string;
  value: string;
  /** The closing fence hasn't arrived yet. */
  open: boolean;
  env: RenderEnv;
  style: unknown;
}

const primitives = { View, Text, Pressable };
// The highlighter sets `white-space: pre` on the web so long lines scroll. Wrapping needs it undone
// on its own Text; native has no such style and ignores the key.
const unwrap = { whiteSpace: 'pre-wrap' } as object;
const WrapText = (props: ComponentProps<typeof Text>) => (
  <Text {...props} style={[props.style, unwrap]} />
);
const wrapPrimitives = { View, Text: WrapText, Pressable };

const Plain = ({ value, style, env }: { value: string; style: unknown; env: RenderEnv }) => (
  <Text {...env.textProps} selectable style={style as object}>
    {value}
  </Text>
);

export function CodeBlock({ lang, value, open, env, style }: CodeBlockProps) {
  const { s, highlight } = env;
  // The app's own handler wins; without one, expo-clipboard if it is installed; otherwise no button.
  const copy = env.allowCopy ? (env.onCopy ?? copyToClipboard) : undefined;
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [failed, setFailed] = useState(false);
  // Only a finished fence, so a half-written picture never flashes. One that doesn't parse stays code.
  const svg =
    env.allowSvgPreview &&
    !failed &&
    !open &&
    SvgXml &&
    /^(svg|xml)$/i.test(lang ?? '') &&
    value.includes('<svg');
  const [preview, setPreview] = useState(true);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  const h = highlight ? highlighter : undefined;
  // The highlighter's palettes say `monospace`, which iOS doesn't know, so it would fall back to the
  // proportional system font. Our code font and size go in the theme, the line height around it.
  const theme = useMemo(() => {
    if (!h) return undefined;
    const { fontFamily, fontSize } = StyleSheet.flatten(s.codeBlockText)!;
    return { ...(env.dark ? h.dark : h.light), fontFamily: fontFamily!, fontSize: fontSize! };
  }, [h, env.dark, s.codeBlockText]);
  const code = h ? (
    <Text {...env.textProps} style={s.codeBlockText}>
      <h.CodeHighlight
        primitives={wrap ? wrapPrimitives : primitives}
        code={value}
        language={fenceLanguage(h.languages, lang)}
        theme={theme}
        format={false}
      />
    </Text>
  ) : (
    <Plain value={value} style={s.codeBlockText} env={env} />
  );
  return (
    <View style={style as object}>
      {lang || copy || env.allowWrap ? (
        <View style={s.codeHeader}>
          <Text
            {...env.textProps}
            accessibilityLabel={lang ? `${lang} code` : undefined}
            style={[s.codeBlockLang, s.codeBlockLangName]}>
            {lang}
          </Text>
          {svg ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={preview ? 'Show the code' : 'Show the picture'}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={() => setPreview((v) => !v)}>
              <Text {...env.textProps} style={s.codeBlockLang}>
                {preview ? 'Code' : 'Preview'}
              </Text>
            </Pressable>
          ) : null}
          {env.allowWrap && !(svg && preview) ? (
            <Pressable
              accessibilityRole="switch"
              accessibilityLabel="Wrap lines"
              accessibilityState={{ checked: wrap }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={() => setWrap((v) => !v)}>
              <Text {...env.textProps} style={[s.codeBlockLang, wrap && s.codeButtonOn]}>
                Wrap
              </Text>
            </Pressable>
          ) : null}
          {copy ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Copy code"
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={() => {
                copy(value);
                setCopied(true);
              }}>
              <Text {...env.textProps} style={s.codeBlockLang}>
                {copied ? 'Copied' : 'Copy'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {svg && preview ? (
        // `SvgXml` reports a parse error while rendering, so the switch to code waits a tick.
        <SvgPreview xml={value} env={env} onError={() => queueMicrotask(() => setFailed(true))} />
      ) : wrap ? (
        code
      ) : (
        <ScrollView horizontal contentContainerStyle={s.codeScroll}>
          {code}
        </ScrollView>
      )}
    </View>
  );
}
