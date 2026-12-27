<div align="center">

# @axonpack/expo-device-insights

**Read an Android phone's battery, screen time and notifications from JavaScript.**

Battery, charging, volume, ringer mode and network need no permission. Screen time, app usage and
notifications need the user to turn on usage access and notification access in Settings, and the
package opens those screens. While sharing is on, an ongoing notification tells the user.

**[Documentation](https://axonpack.dev/docs/expo-device-insights)** · [Quick start](https://axonpack.dev/docs/expo-device-insights/quick-start) · [Reference](https://axonpack.dev/docs/expo-device-insights/reference) · [Changelog](https://axonpack.dev/docs/expo-device-insights/changelog)

[![npm version](https://img.shields.io/npm/v/@axonpack/expo-device-insights.svg)](https://www.npmjs.com/package/@axonpack/expo-device-insights)
[![npm downloads](https://img.shields.io/npm/dm/@axonpack/expo-device-insights.svg)](https://www.npmjs.com/package/@axonpack/expo-device-insights)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/axonpack/axonpack/blob/main/LICENSE)

</div>

## Installation

```sh
npx expo install @axonpack/expo-device-insights
```

The package has Kotlin code, so it needs a development build (`npx expo run:android`) and does not
run in Expo Go. It supports Android only. On iOS, the web and in a build without the module, every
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
      {status ? `${Math.round(status.battery * 100)}%` : "Not on Android"}
    </Text>
  );
};
```

Screen time and notifications need the user's consent in Settings:

```ts
import {
  getPermissions,
  openUsageAccessSettings,
  readUsage,
  startSharing,
} from "@axonpack/expo-device-insights";

if (!getPermissions().usageAccess) openUsageAccessSettings();
else console.log(await readUsage());

startSharing("Sharing with your family", "Battery and screen time are shared.");
```

An [agent skill](https://axonpack.dev/docs/agent-skills) teaches your coding agent this package:
`npx skills add axonpack/skills`.

## Documentation

| Page                                                                              | What is on it                                                        |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [Quick start](https://axonpack.dev/docs/expo-device-insights/quick-start)         | Read the battery, ask for screen time and start sharing              |
| [Readings](https://axonpack.dev/docs/expo-device-insights/readings)               | What each reader returns, and when it returns null                   |
| [Permissions](https://axonpack.dev/docs/expo-device-insights/permissions)         | Usage access and notification access, and how to send the user there |
| [Sharing](https://axonpack.dev/docs/expo-device-insights/sharing)                 | The foreground service, its notification and the 15-minute tick      |
| [Troubleshooting](https://axonpack.dev/docs/expo-device-insights/troubleshooting) | Why a reader returns null, and what to check                         |
| [Reference](https://axonpack.dev/docs/expo-device-insights/reference)             | Every function, type, event and Android declaration                  |
| [Changelog](https://axonpack.dev/docs/expo-device-insights/changelog)             | Every published release, also in [`CHANGELOG.md`](./CHANGELOG.md)    |

## Example app

`example/` is a runnable Expo app that shows every reading, the two permission buttons, the sharing
switch and the notifications that arrive.

```sh
cd example
bun run android
```

## What's built, and what isn't

See [the feature list](https://github.com/axonpack/axonpack/blob/main/packages/@axonpack/expo-device-insights/notes/README.md) for what's built, what the platform can't do, and what's still on the table.
