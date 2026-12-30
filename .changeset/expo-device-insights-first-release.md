---
"@axonpack/expo-device-insights": minor
---

- **Status readings** (Android | iOS): battery, charging, low power mode, thermal state, brightness, media volume and network type, plus ringer mode and the other volumes on Android.
- **Storage** (Android | iOS): free and total bytes with `readStorage`.
- **Change events** (Android | iOS): `onStatusChange` sends the new status when the battery, power mode, thermal state or network changes, plus the ringer on Android and the brightness on iOS.
- **Screen time and app usage** (Android): today's and the week's screen time, usage by hour and by app, once the user turns on usage access.
- **Hooks**: `useDeviceStatus` keeps the status current in a component (Android | iOS), and `useUsageAccess` reads usage access again when the user comes back from Settings (Android).
- **Safe elsewhere**: where a platform has no API for a reading, on the web, in Expo Go and in builds without the module, every reader says it is unavailable instead of throwing.
