import { CodeHighlight } from '@axonpack/react-pretty-print';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { RenderEnv } from '../types/render-env.type';
import { fenceLanguage } from '../utils/fence-language.util';

interface CodeBlockProps {
  lang?: string;
  value: string;
  env: RenderEnv;
  style: unknown;
}

const primitives = { View, Text, Pressable };

export function CodeBlock({ lang, value, env, style }: CodeBlockProps) {
  const { s, onCopy } = env;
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
        <CodeHighlight
          primitives={primitives}
          code={value}
          language={fenceLanguage(lang)}
          theme={env.codeTheme}
          format={false}
        />
      </ScrollView>
    </View>
  );
}
