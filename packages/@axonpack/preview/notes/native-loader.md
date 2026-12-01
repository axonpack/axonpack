# Native loader

Starting the app from a downloaded bundle, and getting back again.

- [x] Starts the app from the chosen preview, with no change to the app's native code
- [x] Switches to another preview or back to the default bundle with one restart
- [x] Works in debug builds too: a chosen preview loads instead of Metro, and going back to the default bundle returns to Metro
- [x] Falls back to the default bundle when a preview crashes before it has started
- [x] Runs a preview made for another native build when QA picks it on purpose, until the app is updated
- [x] Falls back to the default bundle on the next start after a preview made for another build crashed while it ran
- [x] Works next to expo-updates, which keeps managing the default bundle
- [x] Needs the New Architecture; under the old one it logs a warning and always loads the default bundle

Previews need React Native's New Architecture, the default from Expo SDK 53. Under the old one the
package never loads a preview: it logs one warning and the default bundle loads, so the app still
starts.

In a debug build the default bundle is whatever Metro serves. While a preview is chosen it loads from
the device and Metro is not asked; going back to the default bundle reloads from Metro.

If a preview fails before the app has mounted, it is marked broken and the default bundle loads. On
Android that happens straight away: the app restarts into the default bundle. On iOS the failed preview
leaves a blank screen until the app is closed and opened again, and that next start is the default
bundle. Errors that do not come from a starting preview are thrown on as usual, so the app behaves as
it would without this package. The mark stays until the preview is downloaded again or switched to,
and a newer revision in the bucket shows as Update available, not Broken.

A choice records the key the preview was made for, and a start on a build with another key drops it
(`madeForThisBuild`). That is what keeps a preview chosen before an app update from running on the
new native code. Running another build's preview on purpose needs a way past that check, so there
is a second function, `selectOtherBuild(bundle, key)`. It writes the same choice plus `allowedOn`,
the key of the build that runs now. `madeForThisBuild` lets a different key through only while
`allowedOn` is still this build's key, so the next app update drops the choice as before. `select`
clears `allowedOn`. It is a new function, not a third argument on `select`, because an Expo
function called with more arguments than it declares throws: JS checks
`typeof native.selectOtherBuild === "function"`, the way it checks `clearBroken`, and says to rebuild
when it is missing. Old JS keeps calling the two-argument `select` unchanged. iOS and Android do the
same, in `PreviewState.swift` and `PreviewState.kt`.

With no preview chosen, the package changes nothing at startup: expo-updates, or the bundle inside
the app, loads as usual.

expo-updates is placed ahead of every other module on both platforms, so this package is never
asked first. On Android a chosen preview is also put straight into React's host, in the private
field expo-dev-launcher uses, so it wins even after expo-updates has applied a downloaded update; if
that field is missing, the default bundle loads and a warning says why. On iOS, expo-updates (active
in release builds) and expo-dev-client's launcher (debug builds) start React with their own bundle
URL in place of this package's. With a preview chosen before the launch, the default bundle starts
and the app reloads once straight into the preview. A switch made in the app hands the preview to
React directly, so the start after it does not reload again. That fix was made for the dev
launcher; a release build with expo-updates takes the same path by the code, but it hasn't been
run there. Going back to the default bundle hands
the start back to expo-updates, or to Metro under the dev launcher.

## Testing next to expo-updates

The example leaves expo-updates out, so its default setup stays small. To try the two together:

1. In `example/`, run `npx expo install expo-updates`.
2. Add to `app.json` under `expo`, so expo-updates is on in release builds but never asks the
   network and always starts its embedded update:
   ```json
   "runtimeVersion": "1.0.0",
   "updates": {
     "url": "https://localhost.invalid/preview-example",
     "checkAutomatically": "NEVER",
     "fallbackToCacheTimeout": 0
   }
   ```
3. `npx expo prebuild`, then a release build: `npx expo run:android --variant release` or
   `npx expo run:ios --configuration Release`.
4. With no preview chosen, the app shows the embedded bundle. Choose a preview: it loads, and again
   after closing and reopening the app. Go back to the default bundle: the embedded bundle loads.
5. To check the case where expo-updates has applied a downloaded update, point `updates.url` at a
   real update server (EAS Update, or your own), publish an update, let the app apply it, then
   repeat step 4. Going back to the default bundle should load that update.
