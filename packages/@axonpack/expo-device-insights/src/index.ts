import { requireOptionalNativeModule } from "expo";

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

type Native = {
  readStatus(): DeviceStatus;
  readUsage(): Promise<DeviceUsage | null>;
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
};

/** Null on web and in any build without the module: every reader then says "unavailable". */
const native = requireOptionalNativeModule<Native>("AxonpackDeviceInsights");

export const isAvailable = native !== null;

export const readStatus = (): DeviceStatus | null =>
  native?.readStatus() ?? null;
export const readUsage = async (): Promise<DeviceUsage | null> =>
  (await native?.readUsage()) ?? null;
export const hasUsageAccess = () => native?.hasUsageAccess() ?? false;
export const openUsageAccessSettings = () => native?.openUsageAccessSettings();
