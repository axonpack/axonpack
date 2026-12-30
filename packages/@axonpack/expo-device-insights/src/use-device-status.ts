import { useEffect, useState } from "react";
import { AppState } from "react-native";

import {
  type DeviceStatus,
  onStatusChange,
  readStatus,
} from "./device-insights";

/**
 * The device status, kept current: read on mount, replaced on every `onStatusChange`, and read
 * again when the app comes back to the foreground, since volume changes have no event. `null` when
 * the module is unavailable.
 * @platform android
 * @platform ios
 */
export const useDeviceStatus = (): DeviceStatus | null => {
  const [status, setStatus] = useState(readStatus);
  useEffect(() => {
    const change = onStatusChange(setStatus);
    // Read again once subscribed, so a change since the first render isn't missed.
    setStatus(readStatus());
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") setStatus(readStatus());
    });
    return () => {
      change.remove();
      app.remove();
    };
  }, []);
  return status;
};
