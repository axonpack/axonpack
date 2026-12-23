import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useCounter } from '../stores/counter.store';

export default function Home() {
  const { count, increment } = useCounter();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit app/index.tsx</Text>
      <Pressable onPress={increment}>
        <Text>Pressed {count} times</Text>
      </Pressable>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  title: { fontSize: 20, fontWeight: '600' },
});
