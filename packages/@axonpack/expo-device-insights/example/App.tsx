import { useEffect, useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  isAvailable,
  openUsageAccessSettings,
  readStorage,
  readUsage,
  useDeviceStatus,
  useUsageAccess,
  type DeviceUsage,
} from "@axonpack/expo-device-insights";

const minutes = (ms: number) => `${Math.round(ms / 60000)} min`;
const gigabytes = (bytes: number) => `${(bytes / 1e9).toFixed(1)} GB`;

export default function App() {
  const status = useDeviceStatus();
  const usageAccess = useUsageAccess();
  const [usage, setUsage] = useState<DeviceUsage | null>(null);

  useEffect(() => {
    readUsage().then(setUsage);
  }, [usageAccess]);

  if (!isAvailable) {
    return (
      <View style={styles.page}>
        <Text>
          The native module is not in this build. Make a development build with
          expo run:android or expo run:ios.
        </Text>
      </View>
    );
  }

  const storage = readStorage();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.h}>Status (updates live)</Text>
      <Text testID="status">{JSON.stringify(status, null, 1)}</Text>
      <Text style={styles.h}>Storage</Text>
      <Text testID="storage">
        {storage
          ? `${gigabytes(storage.freeBytes)} free of ${gigabytes(storage.totalBytes)}`
          : "unavailable"}
      </Text>
      <Text style={styles.h}>Usage access (Android)</Text>
      <Text testID="usage-access">{usageAccess ? "on" : "off"}</Text>
      <Button title="Usage access settings" onPress={openUsageAccessSettings} />
      <Text style={styles.h}>Screen time (Android)</Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, paddingTop: 64, gap: 8 },
  h: { fontWeight: "700", marginTop: 12 },
});
