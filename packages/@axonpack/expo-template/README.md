# Welcome to your Expo app

This is an [Expo](https://expo.dev) project made from
[`@axonpack/expo-template`](https://axonpack.dev/docs/expo-template/) with `create-expo-app`. It has
the Axonpack devtools, an update prompt and preview support already set up.

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Build and start the app

   ```bash
   npx expo run:ios      # or run:android
   ```

   MMKV has native code, so the app runs in a [development build](https://docs.expo.dev/develop/development-builds/introduction/), not in Expo Go. After the first build, `npx expo start` serves the JavaScript to it.

You can start developing by editing the files inside the **src/app** directory. This project uses
[file-based routing](https://docs.expo.dev/router/introduction).

## What is set up

- `src/devtools.ts` holds the devtools config, the query client, the MMKV store and the SQLite
  database. `enabled: __DEV__` switches the devtools off in a release build.
- `src/app/_layout.tsx` mounts the devtools provider once, with the theme, React Query and
  `<UpdatePrompt />` inside it. Press `j` in Metro for the same tabs in React Native DevTools
  (`metro.config.js`).
- `src/app/index.tsx` is one screen with a line each for Zustand, React Query, MMKV and SQLite. Each
  one has a tab in the devtools.
- Set `EXPO_PUBLIC_PREVIEW_S3_URL` to load preview bundles from a bucket.
- `eas.json` has `dev-client`, `preview` and `production` profiles, each on its own channel. Run
  `eas init` and set a bundle identifier and package name in `app.json` first.
- `npm run lint` runs oxlint, and `npx oxfmt` formats.

## Learn more

- [Axonpack docs](https://axonpack.dev/docs/expo-template/): what the template contains and how to change it.
- [Expo documentation](https://docs.expo.dev/): fundamentals and guides.
