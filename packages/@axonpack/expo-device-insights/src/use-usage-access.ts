import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { hasUsageAccess } from "./device-insights";

/**
 * Whether usage access is on, read again when the app comes back to the foreground, since the user
 * turns it on in Settings. Always `false` on iOS, which has no such setting.
 * @platform android
 */
export const useUsageAccess = (): boolean => {
  const [allowed, setAllowed] = useState(hasUsageAccess);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setAllowed(hasUsageAccess());
    });
    return () => sub.remove();
  }, []);
  return allowed;
};
