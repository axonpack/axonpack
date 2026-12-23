import { Markdown, type InlinePlugin } from '@axonpack/streaming-markdown';
import * as ExpoLinking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChatDemo } from './components/ChatDemo';
import { ChatShot } from './components/ChatShot';
import { mathRenderers } from './components/math-renderers';
import { CHAT_REPLY, DEMOS, EXTENSIONS, FEATURES, REPLY, RICH } from './sample';
import { SHOTS } from './shots';

type Tab = 'features' | 'stream' | 'long' | 'chat';

// A long text for the `virtualized` tab: only the rows on screen are drawn.
const LONG = Array.from({ length: 20 }, (_, i) => `## Part ${i + 1}\n\n${RICH}`).join('\n\n');

// Mentions and hashtags, as an example of your own inline syntax.
const PLUGINS: InlinePlugin[] = [
  {
    name: 'mention',
    pattern: /@(\w+)/,
    render: (n) => (
      <Text
        style={{ color: '#1F6FEB', fontWeight: '600' }}
        onPress={() => alert(`@${n.groups[0]}`)}>
        {n.value}
      </Text>
    ),
  },
  {
    name: 'tag',
    pattern: /#(\w+)/,
    render: (n) => <Text style={{ color: '#8250DF' }}>{n.value}</Text>,
  },
];

// An app component the text can embed: <Badge label="..." />.
const COMPONENTS = {
  Badge: ({ label }: { label?: string }) => (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  ),
};
type Scheme = 'light' | 'dark';

const CHUNK = 4;
const TICK_MS = 40;

export default function App() {
  const [tab, setTab] = useState<Tab>('features');
  const [scheme, setScheme] = useState<Scheme>('light');
  const [text, setText] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [smooth, setSmooth] = useState(false);
  // True once a streamed text has all arrived; the demos that set text by hand stay unfinished.
  const [finished, setFinished] = useState(false);
  const [ended, setEnded] = useState(0);
  const [copied, setCopied] = useState('');
  const [doc, setDoc] = useState(`${FEATURES}\n\n${RICH}`);
  const [shot, setShot] = useState<{ key: string; cut?: number; hold?: boolean }>();

  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const dark = scheme === 'dark';

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setStreaming(false);
  }, []);

  const stream = useCallback(
    (source: string) => {
      stop();
      let at = 0;
      setText('');
      setFinished(false);
      setStreaming(true);
      timer.current = setInterval(() => {
        at += CHUNK;
        setText(source.slice(0, at));
        if (at >= source.length) {
          setFinished(true);
          stop();
        }
      }, TICK_MS);
    },
    [stop]
  );

  useEffect(() => stop, [stop]);

  // Open with a link to set the screen, e.g. streamingmarkdownexample://?tab=stream&scheme=dark&demo=reply
  // demo: reply, rich (both streamed) or a key of DEMOS in sample.ts. The simulator has no tap tool, so this is how it is driven there.
  const url = ExpoLinking.useLinkingURL();
  useEffect(() => {
    if (!url) return;
    const q = ExpoLinking.parse(url).queryParams ?? {};
    if (q.tab === 'features' || q.tab === 'stream' || q.tab === 'long' || q.tab === 'chat')
      setTab(q.tab);
    if (q.smooth === '1') setSmooth(true);
    if (q.scheme === 'light' || q.scheme === 'dark') setScheme(q.scheme);
    if (typeof q.shot === 'string' && SHOTS[q.shot])
      setShot({
        key: q.shot,
        cut: typeof q.cut === 'string' ? Number(q.cut) : undefined,
        hold: q.hold === '1',
      });
    else setShot(undefined);
    if (q.demo === 'chat') stream(CHAT_REPLY);
    else if (q.demo === 'reply') stream(REPLY);
    else if (q.demo === 'rich') stream(RICH);
    else if (typeof q.demo === 'string' && DEMOS[q.demo]) setText(DEMOS[q.demo]);
  }, [url, stream]);

  const ui = dark ? DARK : LIGHT;
  const renderers = useMemo(() => mathRenderers(ui.fg), [ui.fg]);

  if (tab === 'chat')
    return (
      <>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <ChatDemo
          text={text}
          streaming={!finished}
          ui={ui}
          dark={dark}
          onBack={() => {
            stop();
            setTab('stream');
          }}
        />
      </>
    );

  if (shot)
    return (
      <>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <ChatShot shot={shot.key} dark={dark} cut={shot.cut} hold={shot.hold} />
      </>
    );

  return (
    <View style={[styles.root, { backgroundColor: ui.bg }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={styles.bar}>
        {(['features', 'stream', 'long'] as const).map((t) => (
          <Button
            key={t}
            id={`tab-${t}`}
            label={{ features: 'Features', stream: 'Stream', long: 'Long' }[t]}
            on={tab === t}
            ui={ui}
            onPress={() => setTab(t)}
          />
        ))}
        <Button
          id="chat"
          label="Chat"
          ui={ui}
          onPress={() => {
            setTab('chat');
            stream(CHAT_REPLY);
          }}
        />
        <Button
          id="scheme"
          label={dark ? 'Light' : 'Dark'}
          ui={ui}
          onPress={() => setScheme(dark ? 'light' : 'dark')}
        />
      </View>

      {tab === 'long' ? (
        <Markdown colorScheme={scheme} streaming={false} virtualized styles={LONG_STYLES}>
          {LONG}
        </Markdown>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          {tab === 'features' ? (
            <Markdown
              colorScheme={scheme}
              streaming={false}
              extensions={[...EXTENSIONS]}
              plugins={PLUGINS}
              components={COMPONENTS}
              renderers={renderers}
              allowCopy
              allowWrap
              allowSvgPreview
              onCopy={setCopied}
              baseUrl="https://picsum.photos/"
              onTaskToggle={(line, checked) => setDoc((d) => flipTask(d, line, checked))}
              onLinkPress={(href) => Linking.openURL(href)}>
              {doc}
            </Markdown>
          ) : null}
          {tab === 'features' && copied ? (
            <Text testID="copied" style={[styles.raw, { color: ui.muted }]}>
              Copied: {copied}
            </Text>
          ) : null}
          {tab === 'stream' ? (
            <>
              <View style={[styles.bar, styles.flush]}>
                <Button
                  id="stream-reply"
                  label="Stream a reply"
                  ui={ui}
                  onPress={() => stream(REPLY)}
                />
                <Button id="stream-rich" label="Stream rich" ui={ui} onPress={() => stream(RICH)} />
                <Button
                  id="stream-bold"
                  label="Open **"
                  ui={ui}
                  onPress={() => setText('This is **bo')}
                />
                <Button
                  id="stream-fence"
                  label="Open fence"
                  ui={ui}
                  onPress={() => setText('Run:\n\n```ts\nconst x = 1;')}
                />
                <Button
                  id="stream-smooth"
                  label={smooth ? 'Smooth on' : 'Smooth off'}
                  ui={ui}
                  onPress={() => setSmooth((v) => !v)}
                />
                {streaming ? <Button id="stream-stop" label="Stop" ui={ui} onPress={stop} /> : null}
              </View>
              <View testID="stream-output">
                <Markdown
                  colorScheme={scheme}
                  streaming={!finished}
                  smooth={smooth}
                  onStreamingEnd={() => setEnded((n) => n + 1)}
                  extensions={[...EXTENSIONS]}
                  plugins={PLUGINS}
                  components={COMPONENTS}
                  renderers={renderers}
                  cursor={streaming}
                  fadeIn
                  direction="auto"
                  allowCopy
                  allowWrap
                  allowSvgPreview
                  onTaskToggle={(line, checked) => setText((t) => flipTask(t, line, checked))}>
                  {text}
                </Markdown>
              </View>
              <Text testID="stream-ended" style={[styles.raw, { color: ui.muted }]}>
                Streams ended: {ended}
              </Text>
              <Text style={[styles.raw, { color: ui.muted }]}>Raw text so far:</Text>
              <Text testID="stream-raw" style={[styles.raw, { color: ui.muted }]}>
                {text}
              </Text>
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

// Flips `[ ]` and `[x]` on the line the box came from.
function flipTask(text: string, line: number, checked: boolean) {
  const lines = text.split('\n');
  lines[line] = lines[line].replace(/\[[ xX]\]/, checked ? '[x]' : '[ ]');
  return lines.join('\n');
}

interface Ui {
  bg: string;
  fg: string;
  muted: string;
  chip: string;
}
const LIGHT: Ui = { bg: '#FFFFFF', fg: '#1A1A1A', muted: '#57606A', chip: '#EEF0F3' };
const DARK: Ui = { bg: '#0D1117', fg: '#E6E6E6', muted: '#9DA7B3', chip: '#222A33' };

function Button({
  id,
  label,
  on,
  ui,
  onPress,
}: {
  id: string;
  label: string;
  on?: boolean;
  ui: Ui;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.chip, { backgroundColor: on ? '#1F6FEB' : ui.chip }]}>
      <Text style={{ color: on ? '#FFFFFF' : ui.fg }}>{label}</Text>
    </Pressable>
  );
}

const LONG_STYLES = { body: { paddingHorizontal: 16 } };

const styles = StyleSheet.create({
  root: { flex: 1, paddingTop: 56 },
  bar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  flush: { paddingHorizontal: 0 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  body: { padding: 16, paddingBottom: 64 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#1F6FEB',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  badgeText: { color: '#FFFFFF', fontWeight: '600' },
  raw: { marginTop: 16, fontFamily: 'Menlo', fontSize: 12 },
});
