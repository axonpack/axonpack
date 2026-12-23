import { useQuery } from '@tanstack/react-query';
import { useTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { database, storage } from '@/devtools';
import { useCounter } from '@/hooks/use-counter';

// SQLite: a table with one row, counting how many times the app was opened.
database.execSync('CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, count INTEGER)');
database.runSync('INSERT OR IGNORE INTO visits (id, count) VALUES (1, 0)');
database.runSync('UPDATE visits SET count = count + 1 WHERE id = 1');
const visits = database.getFirstSync<{ count: number }>('SELECT count FROM visits')?.count;

export default function Home() {
  const { colors } = useTheme();
  const { count, increment } = useCounter();
  // React Query: any async function works, here one that needs no network.
  const { data: time } = useQuery({
    queryKey: ['time'],
    queryFn: async () => new Date().toLocaleTimeString(),
  });
  // MMKV: the value is still there after a restart.
  const [note, setNote] = useState(() => storage.getString('note') ?? 'tap to save');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Edit src/app/index.tsx</Text>
      <Pressable onPress={increment}>
        <Text style={{ color: colors.text }}>Zustand: pressed {count} times</Text>
      </Pressable>
      <Text style={{ color: colors.text }}>React Query: loaded at {time ?? '...'}</Text>
      <Pressable
        onPress={() => {
          const next = `saved at ${new Date().toLocaleTimeString()}`;
          storage.set('note', next);
          setNote(next);
        }}
      >
        <Text style={{ color: colors.text }}>MMKV: {note}</Text>
      </Pressable>
      <Text style={{ color: colors.text }}>SQLite: opened {visits} times</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  title: { fontSize: 20, fontWeight: '600' },
});
