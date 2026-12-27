import { requireOptionalNativeModule } from "expo";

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

type Native = {
  readStatus(): DeviceStatus;
  readUsage(): Promise<DeviceUsage | null>;
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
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
 * Reads the battery, volume, ringer and network now. `null` when the module is unavailable.
 * @platform android
 * @platform ios
 */
export const readStatus = (): DeviceStatus | null =>
  native?.readStatus() ?? null;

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
