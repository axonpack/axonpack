import { useCallback, useEffect, useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  hasUsageAccess,
  isAvailable,
  openUsageAccessSettings,
  readStatus,
  readUsage,
  type DeviceUsage,
} from "@axonpack/expo-device-insights";

const minutes = (ms: number) => `${Math.round(ms / 60000)} min`;

export default function App() {
  const [, refresh] = useState(0);
  const [usage, setUsage] = useState<DeviceUsage | null>(null);

  const reload = useCallback(() => {
    refresh((n) => n + 1);
    readUsage().then(setUsage);
  }, []);

  useEffect(reload, [reload]);

  if (!isAvailable) {
    return (
      <View style={styles.page}>
        <Text>
          The native module is not in this build. Make a development build with
          expo run:android.
        </Text>
      </View>
    );
  }

  const status = readStatus();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.h}>Status</Text>
      <Text testID="status">
        {status ? JSON.stringify(status) : "unavailable"}
      </Text>
      <Text style={styles.h}>Usage access</Text>
      <Text testID="usage-access">{hasUsageAccess() ? "on" : "off"}</Text>
      <Button title="Usage access settings" onPress={openUsageAccessSettings} />
      <Text style={styles.h}>Screen time</Text>
      <Text testID="usage">
        {usage
          ? `today ${minutes(usage.todayMs)}, week ${minutes(usage.weekMs)}`
          : "needs usage access"}
      </Text>
      {usage?.apps.slice(0, 5).map((a) => (
        <Text key={a.app}>
          {a.label}: {minutes(a.foregroundMs)}
        </Text>
      ))}
      <Button title="Refresh" onPress={reload} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, paddingTop: 64, gap: 8 },
  h: { fontWeight: "700", marginTop: 12 },
});
