import { Markdown } from '@axonpack/streaming-markdown';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { EXTENSIONS } from '../sample';
import { SHOTS } from '../shots';
import { mathRenderers } from './math-renderers';

// One chat turn with no example chrome, for the docs screenshots.
export function ChatShot({
  shot,
  dark,
  cut,
  hold,
}: {
  shot: string;
  dark: boolean;
  cut?: number;
  hold?: boolean;
}) {
  const { prompt, reply } = SHOTS[shot];
  const streaming = cut !== undefined && cut < reply.length;
  const ui = dark ? DARK : LIGHT;
  const renderers = useMemo(() => mathRenderers(ui.fg), [ui.fg]);
  return (
    <View style={[styles.root, { backgroundColor: ui.bg }]}>
      <View style={[styles.header, { borderColor: ui.line }]}>
        <Text style={[styles.title, { color: ui.fg }]}>Assistant</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={[styles.bubble, { backgroundColor: ui.bubble }]}>
          <Text style={[styles.prompt, { color: ui.fg }]}>{prompt}</Text>
        </View>
        <Markdown
          colorScheme={dark ? 'dark' : 'light'}
          palette={{ text: ui.fg }}
          streaming={streaming}
          cursor
          extensions={[...EXTENSIONS]}
          allowCopy
          allowWrap
          allowSvgPreview
          direction="auto"
          holdUntilDone={hold ? HOLD : undefined}
          renderers={renderers}
          onLinkLongPress={(href) => alert(`Held: ${href}`)}
          onCopy={() => {}}
          onTaskToggle={() => {}}>
          {streaming ? reply.slice(0, cut) : reply}
        </Markdown>
      </ScrollView>
    </View>
  );
}

const HOLD = ['code', 'table'] as ('code' | 'table')[];

const LIGHT = { bg: '#FFFFFF', fg: '#1A1A1A', bubble: '#EEF1F5', line: '#E5E7EB' };
const DARK = { bg: '#0D1117', fg: '#E6E6E6', bubble: '#1C232C', line: '#21262D' };

const styles = StyleSheet.create({
  root: { flex: 1, paddingTop: 54 },
  header: {
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 17, fontWeight: '600' },
  body: { padding: 20, paddingBottom: 64 },
  bubble: {
    alignSelf: 'flex-end',
    maxWidth: '80%',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 20,
  },
  prompt: { fontSize: 16, lineHeight: 22 },
});
