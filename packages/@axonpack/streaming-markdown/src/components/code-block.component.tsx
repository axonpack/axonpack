import { Pressable, ScrollView, Text, View } from 'react-native';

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
  return (
    <View style={style as object}>
      {lang || onCopy ? (
        <View style={s.codeHeader}>
          <Text style={s.codeBlockLang}>{lang}</Text>
          {onCopy ? (
            <Pressable accessibilityRole="button" onPress={() => onCopy(value)}>
              <Text style={s.codeBlockLang}>Copy</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <ScrollView horizontal contentContainerStyle={s.codeScroll}>
        {h ? (
          <h.CodeHighlight
            primitives={primitives}
            code={value}
            language={fenceLanguage(h.languages, lang)}
            theme={env.dark ? h.dark : h.light}
            format={false}
          />
        ) : (
          <Plain value={value} style={s.codeBlockText} />
        )}
      </ScrollView>
    </View>
  );
}
