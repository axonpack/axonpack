---
"@axonpack/expo-device-insights": minor
---

- **Status readings**: battery, charging, volume levels, ringer mode and network type of an Android phone, from JavaScript.
- **Screen time and app usage**: today's and the week's screen time, usage by hour and by app, once the user turns on usage access.
- **Media time**: how long audio played today, counted while sharing is on.
- **Notifications**: forwards short, filtered notifications other apps post while sharing is on and notification access is granted (no secret, call, system or one-time-code ones), and queues up to 200 on the phone for the app to drain.
- **Sharing**: `startSharing` and `stopSharing` run a foreground service behind an ongoing notification whose wording you set, and that comes back if the user swipes it away.
- **Safe elsewhere**: on iOS, the web, Expo Go and builds without the module, every reader says it is unavailable instead of throwing.
