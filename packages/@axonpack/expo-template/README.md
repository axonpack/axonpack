# My app

An Expo SDK 58 app made from `@axonpack/expo-template`.

```bash
npx expo run:ios        # or run:android: builds the development build (MMKV needs it, Expo Go can't)
npx expo start          # then serves the JS to it
npm run lint            # oxlint
npm run typecheck       # tsc
```

What is already set up:

- **Devtools.** `devtools.ts` holds the config and `providers/app-providers.tsx` mounts the provider
  once. `enabled: __DEV__` switches them off in a release build. Press `j` in Metro for the same tabs
  in React Native DevTools.
- **Updates.** `<UpdatePrompt />` asks the user to update when the store has a newer version.
  `expo-updates` is installed, with `runtimeVersion` set to follow the app version.
- **Previews.** The `@axonpack/preview` plugin is in `app.json`. Set `EXPO_PUBLIC_PREVIEW_S3_URL` to
  load preview bundles from a bucket.
- **Builds.** `eas.json` has `dev-client`, `preview` and `production` profiles, each on its own
  channel. Run `eas init` and set a bundle identifier and package name in `app.json` first.

Docs: https://axonpack.dev/docs/expo-template/
