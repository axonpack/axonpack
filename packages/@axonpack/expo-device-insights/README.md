<div align="center">

<img src="https://raw.githubusercontent.com/axonpack/axonpack/main/packages/@axonpack/expo-devtools/docs/logo.png" width="88" alt="Axonpack" />

# @axonpack/expo-device-insights

**Read the device's battery, volume, network, screen time and app usage from JavaScript.**

Platforms: Android | iOS. Battery, power mode, thermal state, brightness, storage, volume and
network need no permission. Screen time and
app usage are Android only, and need the user to turn on usage access in Settings; the package opens
that screen.

**[Documentation](https://axonpack.dev/docs/expo-device-insights)** · [Quick start](https://axonpack.dev/docs/expo-device-insights/quick-start) · [Reference](https://axonpack.dev/docs/expo-device-insights/reference) · [Changelog](https://axonpack.dev/docs/expo-device-insights/changelog)

[![npm version](https://img.shields.io/npm/v/@axonpack/expo-device-insights.svg)](https://www.npmjs.com/package/@axonpack/expo-device-insights)
[![npm downloads](https://img.shields.io/npm/dm/@axonpack/expo-device-insights.svg)](https://www.npmjs.com/package/@axonpack/expo-device-insights)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/axonpack/axonpack/blob/main/LICENSE)

</div>

## Installation

```sh
npx expo install @axonpack/expo-device-insights
```

The package has Kotlin and Swift code, so it needs a development build (`npx expo run:android` or
`npx expo run:ios`) and does not run in Expo Go. On the web and in a build without the module, every
reader says it is unavailable instead of throwing. The package is built and tested on Expo SDK 58
(React Native 0.88, React 19.3); older SDKs aren't tested.

## Setup

There is no config plugin and no `app.json` change. Read the battery:

```tsx
import { readStatus } from "@axonpack/expo-device-insights";
import { Text } from "react-native";

export const Battery = () => {
  const status = readStatus();
  return (
    <Text>
      {status ? `${Math.round(status.battery * 100)}%` : "Unavailable"}
    </Text>
  );
};
```

Screen time needs the user's consent in Settings (Only for: Android):

```ts
import {
  hasUsageAccess,
  openUsageAccessSettings,
  readUsage,
} from "@axonpack/expo-device-insights";

if (!hasUsageAccess()) openUsageAccessSettings();
else console.log(await readUsage());
```

An [agent skill](https://axonpack.dev/docs/agent-skills) teaches your coding agent this package:
`npx skills add axonpack/skills`.

## Platforms

| API                       | Platforms         |
| ------------------------- | ----------------- |
| `isAvailable`             | Android \| iOS    |
| `readStatus`              | Android \| iOS    |
| `readStorage`             | Android \| iOS    |
| `readUsage`               | Only for: Android |
| `hasUsageAccess`          | Only for: Android |
| `openUsageAccessSettings` | Only for: Android |
| `onStatusChange`          | Android \| iOS    |
| `useDeviceStatus`         | Android \| iOS    |
| `useUsageAccess`          | Only for: Android |

On iOS, `readStatus` returns `null` for `ringer` and for every volume but `media`, since iOS has no
public API for them. `readUsage` resolves to `null`, because other apps' screen time needs Apple's
FamilyControls entitlement, which the package doesn't use.

## Documentation

| Page                                                                              | What is on it                                                     |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [Quick start](https://axonpack.dev/docs/expo-device-insights/quick-start)         | Read the battery, then ask for screen time                        |
| [Readings](https://axonpack.dev/docs/expo-device-insights/readings)               | What each reader returns, and when it returns null                |
| [Permissions](https://axonpack.dev/docs/expo-device-insights/permissions)         | Usage access, and how to send the user there                      |
| [Troubleshooting](https://axonpack.dev/docs/expo-device-insights/troubleshooting) | Why a reader returns null, and what to check                      |
| [Reference](https://axonpack.dev/docs/expo-device-insights/reference)             | Every function, type, event and Android declaration               |
| [Changelog](https://axonpack.dev/docs/expo-device-insights/changelog)             | Every published release, also in [`CHANGELOG.md`](./CHANGELOG.md) |

## Example app

`example/` is a runnable Expo app that shows the live status, storage, usage access and screen
time.

```sh
cd example
bun run android   # or: bun run ios
```

## What's built, and what isn't

See [the feature list](https://github.com/axonpack/axonpack/blob/main/packages/@axonpack/expo-device-insights/notes/README.md) for what's built, what the platform can't do, and what's still on the table.
