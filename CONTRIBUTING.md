# Contributing to Axonpack

Thanks for taking the time to contribute! This repo hosts `@axonpack/*` — free, open-source
foundation libraries for React Native / Expo apps. Six are published:
[`@axonpack/expo-devtools`](./packages/@axonpack/expo-devtools) and
[`@axonpack/react-pretty-print`](./packages/@axonpack/react-pretty-print). A third,
[`@axonpack/react-native-devtools-tab`](./packages/@axonpack/react-native-devtools-tab), puts your
own tab in React Native DevTools. The fourth,
[`@axonpack/in-app-updates`](./packages/@axonpack/in-app-updates), checks the stores for a newer
version of the app and shows an update modal. The fifth,
[`@axonpack/preview`](./packages/@axonpack/preview), is for pull request previews over the air: it
publishes a JS bundle per branch to your own bucket and lets QA switch to it in the installed app,
with no native rebuild. The sixth,
[`@axonpack/streaming-markdown`](./packages/@axonpack/streaming-markdown), shows markdown in React
Native and Expo, including text that is still streaming in. The seventh,
[`@axonpack/expo-template`](./packages/@axonpack/expo-template), is a starter app for
`create-expo-app --template` with the devtools and the other packages already set up. An eighth,
[`@axonpack/expo-device-insights`](./packages/@axonpack/expo-device-insights), reads battery, volume,
network, screen time, app usage and notifications from an Android phone. The devtools
[documentation](https://axonpack.dev/docs/expo-devtools) covers what it does, and its
[notes](./packages/@axonpack/expo-devtools/notes/README.md) record what is built, area by area, and
what is still open.

Please read our [Code of Conduct](./CODE_OF_CONDUCT.md) before participating.

## Prerequisites

- [Bun](https://bun.sh) 1.4.2 (pinned via `devEngines.packageManager` in the root `package.json`)
- Node.js >= 24
- Xcode / Android Studio only if you need to run the example app's native builds
  (`expo run:ios` / `expo run:android`)

## Getting set up

```sh
git clone https://github.com/axonpack/axonpack.git
cd axonpack
bun install
```

Always run `bun install` from the **repo root**, not from inside a package or example — bun's
workspace linking depends on the root lockfile. This also runs `prepare` (husky git hooks)
automatically.

`marketing/` is a private submodule set to `update = none`, so clones and the Cloudflare build skip
it. With access, fetch it with
`git -c submodule.marketing.update=checkout submodule update --init marketing`.

> New scoped package? The root `workspaces` glob is non-standard: `packages/*`,
> `packages/@axonpack/*`, and one entry per example app. A plain `packages/*` glob doesn't
> match `packages/@axonpack/expo-devtools` (two levels deep), so scoped packages need the second entry.
> Each package's own example app also needs its own explicit workspace entry, or its
> `@axonpack/<package>` dependency won't resolve locally — `@axonpack/react-pretty-print` has two
> examples, so it has two entries. There is deliberately **no `apps/*`**.

## Project structure

```
packages/@axonpack/<name>/       # a published package
packages/@axonpack/<name>/example/  # its Expo example/demo app
                                 #   (react-pretty-print has example-web + example-native instead,
                                 #    since it serves React and React Native both)
apps/                          # currently empty — reserved for future standalone apps
notes/@axonpack/<name>/          # symlinks to that package's own notes — see notes/README.md
```

## Development workflow

From the repo root, `turbo` fans commands out to every workspace that defines them:

```sh
bun run build         # turbo run build
bun run lint          # turbo run lint
bun run check-types   # turbo run check-types
CI=1 bun run test     # turbo run test; CI=1 keeps expo-devtools' jest out of watch mode
bun run format        # oxfmt "**/*.{ts,tsx,md}" across the whole repo
```

Working on a specific package (e.g. `@axonpack/expo-devtools`), run its scripts directly from that
package's directory — see that package's own `README.md` for details:

```sh
cd packages/@axonpack/expo-devtools
bun run build
bun run lint
bun run check-types
bun run test
```

To try your changes in the example app:

```sh
cd packages/@axonpack/expo-devtools/example
bun run start   # Expo Go / dev client, no native rebuild
bun run ios     # or: bun run android — full native build via prebuild
```

`@axonpack/react-pretty-print` has two, because it serves React and React Native from one
implementation and both halves need exercising:

```sh
cd packages/@axonpack/react-pretty-print
bun run build   # the web example resolves the compiled build/, so this comes first

cd example-web
bun run dev     # plain React on http://localhost:3000

cd ../example-native
bun run start   # Expo Go
```

Both examples have their own tests — the fixtures they render are load-bearing, since the examples
are how all 38 languages and 130 palettes actually get looked at:

```sh
cd packages/@axonpack/react-pretty-print/example-web    && bun run test
cd packages/@axonpack/react-pretty-print/example-native && bun run test
```

`@axonpack/preview`'s example needs a local S3 server to publish previews to. The whole run,
from starting it to switching previews in the app, is in
[its testing note](packages/@axonpack/preview/notes/testing.md):

```sh
cd packages/@axonpack/preview
bun run storage:local   # MinIO in Docker or Podman
cd example && npx expo run:ios
```

To work on several tasks at once against one installed debug build, start each worktree's Metro
with `npx preview start`; the example's list switches between them
([dev preview servers](packages/@axonpack/preview/notes/dev-preview-servers.md)).

`bun run test` from the root runs every workspace's tests through turbo, which is what CI does on a
pull request. `@axonpack/expo-devtools` runs jest in watch mode unless `CI` is set, so prefix the
root command with `CI=1` locally or it waits for a keypress.

## Coding conventions

Read these before opening a PR — they're enforced in review, not just style suggestions:

- [`CONVENTIONS.md`](./CONVENTIONS.md) — file naming, folder layout, comment style
- [`INPUT_STYLES.md`](./INPUT_STYLES.md) — canonical text-input styling for the devtools UI

## Commits

Commit messages must follow [Conventional Commits](https://www.conventionalcommits.org/) and pass
commitlint (see `commitlint.config.js`):

- **Type** — one of `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
  `chore`, `revert`, `wip`, `release`.
- **Scope** — optional, but if given it must be one of the names in `scope-enum`
  (`commitlint.config.js`): `@axonpack/expo-devtools`, `@axonpack/react-native-devtools-tab`,
  `@axonpack/react-pretty-print`, `@axonpack/in-app-updates`, `@axonpack/expo-device-insights`, `@axonpack/preview`, `@axonpack/streaming-markdown`, `@axonpack/expo-template`, `linter` or `docs`. Commits touching a package's example app conventionally take no scope.

```
feat(@axonpack/expo-devtools): add cookie jar visibility for webview requests
fix(@axonpack/expo-devtools): resolve scroll issue in detail panel
docs: update contributing guide
```

Direct commits to `main` are blocked by a pre-commit hook, so always work on a feature branch:

```sh
git switch -c <type>/<short-description>
```

`pre-commit` also runs `bun run format && bun run lint` before every commit.

## Adding a changeset

User-facing changes to a package should ship with a changeset, so they land in that package's
changelog on release. From the repo root:

```sh
bun run changeset
```

Pick the packages you changed and the bump level. Write the entry for the person using the library,
not for another developer: plain language, one bullet per change, no internal file or function names.

A changeset is also what makes a merge publish. Without one, a merged PR publishes nothing, which is
right for docs, CI and refactors that change no behaviour.

## Opening an issue

Use the issue form. It asks for the package, the problem, a proposal if you have one, what done
looks like, and your versions.

## Submitting a pull request

1. Fork the repo and create your branch from `main`.
2. Make your change, following the conventions above.
3. Add a changeset if the change is user-facing (see above).
4. Make sure `bun run build`, `bun run lint`, `bun run check-types` and `CI=1 bun run test` pass
   from the root. CI runs the same four on the PR.
5. Open a PR and fill in the template: what changed and why, the issue it closes, and the checks.
6. Want someone to try the branch in an app? Add the `preview` label and CI publishes the packages
   to pkg.pr.new and posts an install link on the PR. Nothing reaches npm.

### After it merges

If the PR carries a changeset, the merge publishes a canary of the packages it touched under the
`canary` dist-tag, and opens or refreshes the Version Packages PR with the version bumps and the
changelog. A maintainer merges that PR when a stable release is due, and that merge publishes to
`latest`. The whole flow is in the [Releases](./README.md#releases) section of the README.

By contributing, you agree that your contributions will be licensed under this repo's
[MIT License](./LICENSE).
