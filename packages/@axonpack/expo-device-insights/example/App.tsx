import { useCallback, useEffect, useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  drainNotifications,
  getPermissions,
  isAvailable,
  isSharing,
  onNotification,
  openNotificationAccessSettings,
  openUsageAccessSettings,
  readMediaTodayMs,
  readStatus,
  readUsage,
  startSharing,
  stopSharing,
  type DeviceUsage,
  type PostedNotification,
} from "@axonpack/expo-device-insights";

const minutes = (ms: number) => `${Math.round(ms / 60000)} min`;

export default function App() {
  const [, refresh] = useState(0);
  const [usage, setUsage] = useState<DeviceUsage | null>(null);
  const [posted, setPosted] = useState<PostedNotification[]>(() =>
    drainNotifications(),
  );

  const reload = useCallback(() => {
    refresh((n) => n + 1);
    readUsage().then(setUsage);
  }, []);

  useEffect(() => {
    reload();
    const sub = onNotification(() =>
      setPosted((all) => [...drainNotifications().reverse(), ...all]),
    );
    return () => sub.remove();
  }, [reload]);

  if (!isAvailable) {
    return (
      <View style={styles.page}>
        <Text>
          The native module is not in this build. Run it on Android with expo
          run:android.
        </Text>
      </View>
    );
  }

  const status = readStatus();
  const perms = getPermissions();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.h}>Status</Text>
      <Text testID="status">
        {status ? JSON.stringify(status) : "unavailable"}
      </Text>
      <Text style={styles.h}>Media time today</Text>
      <Text testID="media">{minutes(readMediaTodayMs() ?? 0)}</Text>
      <Text style={styles.h}>Permissions</Text>
      <Text testID="perms">{JSON.stringify(perms)}</Text>
      <Button title="Usage access settings" onPress={openUsageAccessSettings} />
      <Button
        title="Notification access settings"
        onPress={openNotificationAccessSettings}
      />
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
      <Text style={styles.h}>Sharing</Text>
      <Text testID="sharing">{isSharing() ? "on" : "off"}</Text>
      <Button
        title={isSharing() ? "Stop sharing" : "Start sharing"}
        onPress={() => {
          if (isSharing()) stopSharing();
          else
            startSharing(
              "Sharing this phone's status",
              "The example app is sharing battery and screen time.",
            );
          reload();
        }}
      />
      <Text style={styles.h}>Notifications</Text>
      {posted.map((n) => (
        <Text key={n.postedAt}>
          {n.label}: {n.title}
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
