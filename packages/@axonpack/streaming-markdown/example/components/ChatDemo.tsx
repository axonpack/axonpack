import { Markdown } from '@axonpack/streaming-markdown';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export interface ChatColors {
  bg: string;
  fg: string;
  muted: string;
  chip: string;
}

// A small chat screen for the README video: a question, a reply that streams in with `smooth`,
// and an input bar that does nothing. The text comes from the app's stream simulator.
export function ChatDemo({
  text,
  streaming,
  ui,
  dark,
  onBack,
}: {
  text: string;
  streaming: boolean;
  ui: ChatColors;
  dark: boolean;
  onBack: () => void;
}) {
  return (
    <View style={[styles.root, { backgroundColor: ui.bg }]}>
      <View style={[styles.header, { borderColor: ui.chip }]}>
        <Pressable onPress={onBack} hitSlop={12}>
          <Text style={[styles.back, { color: ui.fg }]}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: ui.fg }]}>Storage helper</Text>
        <View style={styles.back} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={[styles.bubble, { backgroundColor: ui.chip }]}>
          <Text style={[styles.question, { color: ui.fg }]}>
            Which storage should I use for my app?
          </Text>
        </View>
        <View style={styles.reply}>
          <Markdown colorScheme={dark ? 'dark' : 'light'} streaming={streaming} smooth cursor>
            {text}
          </Markdown>
        </View>
      </ScrollView>
      <View style={[styles.bar, { borderColor: ui.chip }]}>
        <View style={[styles.input, { backgroundColor: ui.chip }]}>
          <Text style={{ color: ui.muted }}>Message</Text>
        </View>
        <View style={styles.send}>
          <Text style={styles.sendText}>↑</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingTop: 54, paddingBottom: 28 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: { width: 24, fontSize: 28, lineHeight: 30 },
  title: { fontSize: 17, fontWeight: '600' },
  body: { padding: 16, gap: 16 },
  bubble: { alignSelf: 'flex-end', maxWidth: '80%', padding: 12, borderRadius: 16 },
  question: { fontSize: 16 },
  reply: { alignSelf: 'flex-start', maxWidth: '94%' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, opacity: 0.7 },
  send: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F6FEB',
    opacity: 0.5,
  },
  sendText: { color: '#fff', fontSize: 20, fontWeight: '700' },
});
