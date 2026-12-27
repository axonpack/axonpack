import { type EventSubscription, requireOptionalNativeModule } from "expo";

export type DeviceStatus = {
  /** 0..1 */
  battery: number;
  charging: boolean;
  volume: { media: number; ring: number; alarm: number; notification: number };
  ringer: "normal" | "vibrate" | "silent";
  network: "wifi" | "cellular" | "ethernet" | "none" | "other";
};

export type DeviceUsage = {
  todayMs: number;
  weekMs: number;
  byHour: number[];
  apps: {
    app: string;
    label: string;
    foregroundMs: number;
    launches: number;
  }[];
};

export type PostedNotification = {
  app: string;
  label: string;
  title: string;
  text: string;
  postedAt: number;
};

export type InsightPermissions = {
  usageAccess: boolean;
  notificationAccess: boolean;
};

type Native = {
  readStatus(): DeviceStatus;
  readUsage(): Promise<DeviceUsage | null>;
  readMediaTodayMs(): number;
  getPermissions(): InsightPermissions;
  openUsageAccessSettings(): void;
  openNotificationAccessSettings(): void;
  isSharing(): boolean;
  isServiceRunning(): boolean;
  startSharing(title: string, text: string): void;
  stopSharing(): void;
  drainNotifications(): PostedNotification[];
  addListener(event: "onNotification", listener: () => void): EventSubscription;
  addListener(event: "onTick", listener: () => void): EventSubscription;
};

/** Null on web and in any build without the module: every reader then says "unavailable". */
const native = requireOptionalNativeModule<Native>("AxonpackDeviceInsights");

export const isAvailable = native !== null;

const noop = { remove() {} } as EventSubscription;

export const readStatus = (): DeviceStatus | null =>
  native?.readStatus() ?? null;
export const readUsage = async (): Promise<DeviceUsage | null> =>
  (await native?.readUsage()) ?? null;
export const readMediaTodayMs = (): number | null =>
  native?.readMediaTodayMs() ?? null;
export const getPermissions = (): InsightPermissions =>
  native?.getPermissions() ?? { usageAccess: false, notificationAccess: false };
export const openUsageAccessSettings = () => native?.openUsageAccessSettings();
export const openNotificationAccessSettings = () =>
  native?.openNotificationAccessSettings();
export const isSharing = () => native?.isSharing() ?? false;
/** Whether the foreground service, and so its ongoing notification, is up right now. */
export const isServiceRunning = () => native?.isServiceRunning() ?? false;
export const startSharing = (title: string, text: string) =>
  native?.startSharing(title, text);
export const stopSharing = () => native?.stopSharing();
export const drainNotifications = (): PostedNotification[] =>
  native?.drainNotifications() ?? [];
/** A nudge that notifications are queued; read them with `drainNotifications`. */
export const onNotification = (listener: () => void) =>
  native?.addListener("onNotification", listener) ?? noop;
export const onTick = (listener: () => void) =>
  native?.addListener("onTick", listener) ?? noop;
