import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { RenderEnv } from '../types/render-env.type';
import { fenceLanguage, highlighter } from '../utils/highlighter.util';

interface CodeBlockProps {
  lang?: string;
  value: string;
  env: RenderEnv;
  style: unknown;
}

const primitives = { View, Text, Pressable };

const Plain = ({ value, style }: { value: string; style: unknown }) => (
  <Text selectable style={style as object}>
    {value}
  </Text>
);

export function CodeBlock({ lang, value, env, style }: CodeBlockProps) {
  const { s, onCopy, highlight } = env;
  const h = highlight ? highlighter : undefined;
  // The highlighter's palettes say `monospace`, which iOS doesn't know, so it would fall back to the
  // proportional system font. Our code font and size go in the theme, the line height around it.
  const theme = useMemo(() => {
    if (!h) return undefined;
    const { fontFamily, fontSize } = StyleSheet.flatten(s.codeBlockText);
    return { ...(env.dark ? h.dark : h.light), fontFamily: fontFamily!, fontSize: fontSize! };
  }, [h, env.dark, s.codeBlockText]);
  return (
    <View style={style as object}>
      {lang || onCopy ? (
        <View style={s.codeHeader}>
          <Text style={s.codeBlockLang}>{lang}</Text>
          {onCopy ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Copy code"
              onPress={() => onCopy(value)}>
              <Text style={s.codeBlockLang}>Copy</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <ScrollView horizontal contentContainerStyle={s.codeScroll}>
        {h ? (
          <Text style={s.codeBlockText}>
            <h.CodeHighlight
              primitives={primitives}
              code={value}
              language={fenceLanguage(h.languages, lang)}
              theme={theme}
              format={false}
            />
          </Text>
        ) : (
          <Plain value={value} style={s.codeBlockText} />
        )}
      </ScrollView>
    </View>
  );
}
