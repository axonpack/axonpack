import { type EventSubscription, requireOptionalNativeModule } from "expo";

/**
 * The device's state right now. A field iOS has no public API for is `null` there.
 * @platform android
 * @platform ios
 */
export type DeviceStatus = {
  /** Battery level, `0` to `1`. `0` when the device can't tell (the iOS simulator). */
  battery: number;
  /** `true` while plugged in. */
  charging: boolean;
  /** Battery saver on Android, Low Power Mode on iOS. */
  lowPowerMode: boolean;
  /**
   * How hot the device runs, in iOS's four levels; Android's seven are folded into them. `null` on
   * Android 9 and older, which have no thermal API.
   */
  thermalState: "nominal" | "fair" | "serious" | "critical" | null;
  /** Screen brightness, `0` to `1`. */
  brightness: number;
  /**
   * Volume levels, each `0` to `1`. Only `media` (the output volume) is readable on iOS;
   * `ring`, `alarm` and `notification` are `null` there.
   */
  volume: {
    media: number;
    ring: number | null;
    alarm: number | null;
    notification: number | null;
  };
  /** The ringer mode. `null` on iOS, which has no public API for the ring/silent switch. */
  ringer: "normal" | "vibrate" | "silent" | null;
  network: "wifi" | "cellular" | "ethernet" | "none" | "other";
};

/**
 * Screen time and app usage, from Android's usage log.
 * @platform android
 */
export type DeviceUsage = {
  /** Screen time since midnight in milliseconds, not counting the home screen. */
  todayMs: number;
  /** Screen time over the last seven days in milliseconds. */
  weekMs: number;
  /** 24 entries, the milliseconds used in each hour of today. */
  byHour: number[];
  /** Up to 100 apps used today, most used first. */
  apps: {
    app: string;
    label: string;
    foregroundMs: number;
    launches: number;
  }[];
};

/**
 * Free and total bytes of the volume the app stores its data on. On iOS, free counts space the
 * system can clear from purgeable caches.
 * @platform android
 * @platform ios
 */
export type DeviceStorage = { freeBytes: number; totalBytes: number };

type Native = {
  readStatus(): DeviceStatus;
  readStorage(): DeviceStorage | null;
  readUsage(): Promise<DeviceUsage | null>;
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
  addListener(
    event: "onStatusChange",
    listener: (status: DeviceStatus) => void,
  ): EventSubscription;
};

/** Null on web and in any build without the module: every reader then says "unavailable". */
const native = requireOptionalNativeModule<Native>("AxonpackDeviceInsights");

/**
 * `true` when the native module is in the build. `false` on the web, in Expo Go and in a build
 * without the module, where every reader returns `null` or `false`.
 * @platform android
 * @platform ios
 */
export const isAvailable = native !== null;

/**
 * Reads the battery, power mode, thermal state, brightness, volume, ringer and network now. `null`
 * when the module is unavailable.
 * @platform android
 * @platform ios
 */
export const readStatus = (): DeviceStatus | null =>
  native?.readStatus() ?? null;

/**
 * Free and total storage now. `null` when the module is unavailable or the system can't tell.
 * @platform android
 * @platform ios
 */
export const readStorage = (): DeviceStorage | null =>
  native?.readStorage() ?? null;

/**
 * Today's and the last seven days' screen time, by hour and by app. `null` without usage access.
 * On iOS it always resolves to `null`: other apps' screen time needs the FamilyControls
 * entitlement, which this package doesn't use.
 * @platform android
 */
export const readUsage = async (): Promise<DeviceUsage | null> =>
  (await native?.readUsage()) ?? null;

/**
 * Whether the user turned on usage access for the app. Always `false` on iOS, which has no such
 * setting.
 * @platform android
 */
export const hasUsageAccess = () => native?.hasUsageAccess() ?? false;

/**
 * Opens Android's usage access screen. Does nothing on iOS, which has no such screen.
 * @platform android
 */
export const openUsageAccessSettings = () => native?.openUsageAccessSettings();

const noop: EventSubscription = { remove() {} };

/**
 * Calls the listener with the new status when the battery level or charging, power mode, thermal
 * state, network or ringer mode changes, and on iOS the brightness. Volume changes have no event on
 * either platform; they show in the next status. Returns a no-op subscription when unavailable.
 * @platform android
 * @platform ios
 */
export const onStatusChange = (
  listener: (status: DeviceStatus) => void,
): EventSubscription => native?.addListener("onStatusChange", listener) ?? noop;
