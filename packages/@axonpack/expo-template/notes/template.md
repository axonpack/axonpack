# Template

The app `create-expo-app --template @axonpack/expo-template` makes.

- [x] Expo Router with a root layout, one screen and typed routes, laid out like Expo's own templates (`src/app`, `src/hooks`, `@/*` for `src`)
- [x] The devtools mounted once at the root, with a Metro wrap for React Native DevTools
- [x] Devtools off in a release build
- [x] Light and dark themes through the router's `ThemeProvider`, and the React Compiler
- [x] The update prompt, previews, React Query, Zustand, MMKV and SQLite, each with its devtools tab, and one line on the screen to show each works
- [x] `eas.json` with development, preview and production profiles, each on a channel
- [x] oxlint, oxfmt and a strict `tsconfig`
- [ ] A template for another Expo SDK
- [ ] Adding the devtools to an existing app

## What the design turns on

**The package is the app.** `create-expo-app` takes the package's files as the new project, so the
package root holds `app/`, `package.json` and the rest, and `.npmignore` keeps `checks/` and `notes/`
out. `README.md` always ships, so it is written for the app's owner, in the shape of Expo's own. The devtools wiring lives in `src/devtools.ts` so the whole setup can change in one file when a package moves a feature into a support. `gitignore` has no dot because
npm drops a `.gitignore`; `create-expo-app` renames it.

**One major per Expo SDK.** The major is the SDK (`58.x.x`), so `@58` picks the template for that SDK
and an older one stays installable. Dependencies use Expo's own ranges (`~`) and the `@axonpack/*`
packages use `^`. A new SDK is a new copy of the package, published under its own major.

**The devtools range.** `src/devtools.ts` uses the Query and SQLite supports, which need `@axonpack/expo-devtools` 3.16 or later. The range stays at the workspace version until the release PR raises it.

**The checks.** `checks/template.test.ts` (run with `bun test`) checks the library list, the version
ranges against the sibling packages in this repo, and that the devtools are gated on `__DEV__`.
`checks/e2e.sh` packs the template, makes an app from the tarball, installs it, and runs
`expo install --check`, `tsc`, `oxlint` and `expo export` for both platforms.

## Won't do

- A scaffolding command of our own. `create-expo-app` already makes the app from a template.
