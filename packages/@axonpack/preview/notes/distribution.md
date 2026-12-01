# Distribution

Publishing a preview so installed apps can find it.

- [x] Publishes a preview from the developer's machine with one command
- [x] Replaces a preview when the same branch is published again
- [x] Gives every preview a changelog, from the branch's commits unless one is passed in
- [x] Keeps one list per native build for the app, and one list of everything for people
- [x] Keeps each app in a folder named after its slug, so several apps can share one bucket
- [x] Removes a preview, and cleans up files nothing uses any more
- [x] Lists every published copy of a preview as its own row, with where it's listed, from the CLI
- [x] Removes several previews in one run, by id or ticked in a checklist in the terminal
- [x] Removes only one environment's or one build's copy of an id
- [x] Fits the list and the checklist to the terminal's width, and keeps PUBLISHED and ENV in view beside a long id
- [x] Records the EAS environment a preview was built with, so the app can show it
- [x] Runs against a local S3 server while developing
- [x] Shows upload progress, and says how many files the bucket already had
- [x] Uploads twelve files at a time, and starts no new one after a failure
- [x] Publishes both platforms at the same time, and uploads a file they share once
- [x] Names the request and the network error when a request fails, and sends it again when the
      connection dropped

Previews go to an S3-compatible bucket: S3, R2, MinIO or any other host with the S3 API. The app
gets the endpoint, the bucket and, for a private bucket, a read-only key from the config it passes
in.

## Commands

Run from the app's root (`--project <dir>` otherwise). `preview --help` lists the commands and how
to start, and `preview <command> --help` (or `preview help <command>`) gives one command's options,
bucket variables and examples. The texts are in `src/constants/cli/help.const.ts`. An unknown
command, a bad flag or a missing bucket variable stops with one line that points at the help.

```sh
npx preview publish                  # id = git branch, both platforms; asks for the title
npx preview publish --id task-1 --changelog="- Fixes the login"
npx preview list                     # one row per published copy, newest first
npx preview unpublish task-1
npx preview unpublish task-1 --environment development
npx preview unpublish                # tick previews in a checklist
npx preview prune
```

`list` reads every `<slug>/index/<platform>/<key>.json` through `ListObjectsV2`, not `index.json`,
which drops a list once it is empty and so can't show it with `--all`. `groupPreviews`
(`src/utils/publish/list.util.ts`) makes one row per published copy, never merging by id: entries
of one id, environment and `publishedAt` share a row, one list per platform, which is what one
publish run writes for Android and iOS. Anything else (another environment, another build, a
second run) is another row with its own time and lists. An earlier version kept one row per id
with the newest entry's fields, which hid a second environment's copy. `tableLines` fits the rows
in the terminal's width (`process.stdout.columns`, 100 when it isn't a terminal): branch and author
shrink and then go, then the exact time, then the title and LISTED are cut, and ENV goes last,
since it tells two copies apart. The id is never cut. When ENV would still go, or the line is still
too wide, an id over a third of the width moves to the end of the line, where it may wrap, and the
other columns get the width less 16 for the id's start. The checklist passes `clip`, since a
wrapped line can't be redrawn, so there the id is cut at the edge.
`--current` builds the key as `publish` does (`compatibilityKey`, with a fingerprint per platform
under `fingerprint` compatibility). 0.1.0's lists outside the slug folder aren't read, as
`unpublish` and `prune` don't touch them either.

`unpublish` takes targets: an id, or an id with `environment` (null for copies without one) or
`key`, from `--environment` (`none` for null) and `--key`. `index.json` doesn't record the
environment, so with one each candidate build's list is read first. A ticked checklist row is a
target with that row's `listed`, so only those lists lose the id. The match is checked again inside
`updateJson`, since another run may have changed the list in between. The sample workflows pass
the pull request's environment when it closes, so closing one of two pull requests from one branch
keeps the other's preview.

`unpublish` warns about an id `index.json` doesn't list, with a pointer to `preview list`, and still
removes the others with exit 0, since the sample workflows unpublish every closed pull request.
Enter with nothing ticked takes the row under the cursor; Esc exits 0 and Ctrl-C 130. With no id and a terminal, it draws the same table as a checklist:
`picker.util.ts` holds the state and the drawing (pure, tested key by key), and
`pick.service.ts` reads keys with Node's own `readline` in raw mode and asks to confirm unless
`--yes`. Without a terminal it needs an id.

`publish` builds with `expo export:embed --dev false --bytecode`, the same step a release build
runs, so the bundle is Hermes bytecode with its images beside it. It runs the app's own
`expo/bin/cli`, resolved from the app's folder, with `process.execPath`. Through `npx`, npm printed
`EBADDEVENGINES` in a workspace whose `devEngines` names pnpm or bun. It builds in a copy of the project
with its own install, unless `--in-place` (see [bundles.md](./bundles.md)). It reads the `compatibility`
option from the app config (see [bundles.md](./bundles.md)), builds the same key the app was built
with, records the app version and the native fingerprint either way, uploads each file once under
its sha256 (twelve at a time), writes the preview's manifest, and only then adds it to the lists. `--compatibility`
overrides the option, with a warning, since a build of the app would then not list the preview. An app never sees a preview whose files
are not all there. The changelog is the commit subjects since the branch left the base branch
(`--base`, default: the repo's default branch); `--changelog=<text>` or `--changelog-file` replace it.

### Output and errors

Each file is a `HEAD` and, when the bucket doesn't have it, a `PUT`. Twelve files go at once per
platform, through `forEachAtOnce` (`src/utils/s3/for-each-at-once.util.ts`), the same queue the
app's download uses. Most of a request is waiting on the server, so one at a time a small file took
about as long as a big one. Against a local fake bucket that added 300 ms to each `PUT`, the
example's 44 Android files took 13.4 s one at a time and 3.4 s four at a time. Four still left a
slow link idle between the small files of a web export, and S3 has no batch `PUT`, so the count went
to twelve. After the first failure no file starts, the ones on the way are awaited, and the first
error is thrown.

Both platforms upload at once and share one promise per sha256, so a file both carry (a file set's)
is sent once. Only the platform whose call started the upload counts it as new; the other counts it
as already in the bucket, so the two summaries don't both claim it.

While it uploads, `publish` prints `<platform>: uploading <n>/<total> (<done>/<all> MB) <path>`:
the files finished, their MB, and the file started last. In a terminal that is one line redrawn in
place as each file starts and finishes (cut to the terminal's width, since a wrapped line can't be
redrawn) and cleared at the end; when a request fails it stays, so the error under it shows how far
the upload got. With two platforms, or without a terminal, it is printed after every 20th finished
file instead, since two platforms redrawing one line overwrite each other. The summary is
`<platform>: <n> files, <new> new, <skipped> already in the bucket`.

Every request goes through `s3Fetch` (`src/services/s3/s3.service.ts`), the app's too. When `fetch`
throws, Node's message is only `fetch failed` and the reason is on `cause`, so `s3Fetch` throws
`<METHOD> <key> failed: <code> <message>` with the original as `cause`. Without a code on the cause
(React Native's fetch sets none) it keeps fetch's own message first, which is what the list's error
matching reads. It retries only a thrown fetch whose cause code is `ECONNRESET`, `ECONNREFUSED`,
`ETIMEDOUT`, `EPIPE`, `UND_ERR_SOCKET` or `UND_ERR_CONNECT_TIMEOUT`, after 1, 2 and 4 s, and then says
`failed after 4 tries`. An HTTP status is never retried, and since React Native's fetch sets no
cause code, the app never retries at all. Every request is safe to send twice: reads, files named by their hash, manifests that are overwritten
anyway, and the two lists, where a repeat whose first try landed gets 412 and `updateJson` reads its
own write back and writes the same change again (`upsertPreview`, `removePreview` and
`syncRootVersion` give the same result when run twice). A publish that stopped partway can be run
again; the files already up are skipped.

### EAS environment

`--environment <name>` builds with an EAS environment's variables, like `eas update --environment`:

```sh
npx preview publish --environment preview
```

It runs `eas env:pull --environment <name> --non-interactive` into a temp folder outside the app,
reads the file and deletes it. The values go into the environment of everything publish runs that
reads the app config: the config itself (app version, slug), the fingerprint and `expo
export:embed`, so the key matches a build made in that environment. A variable already set in the
shell wins over the EAS one. Without the flag nothing changes and eas-cli is never called.

It needs eas-cli installed, a login (`eas login`, or `EXPO_TOKEN` in CI) and the app linked to an
EAS project (`eas init`); publish says which one is missing. Variables with **secret** visibility
are never readable outside EAS servers: `eas env:pull` leaves them out (as a comment), so set them
in the shell if the bundle needs them. Plain text and sensitive ones come through. A file-type
variable is written by `eas env:pull` itself into the app's `.eas/.env/` folder whatever `--path`
says, and its value is that file's path. `pullEasEnv` copies each such file into the run's temp
folder, points the value there, and deletes what the pull added (`.eas`, `.eas/.env` or single
files, whichever it created); a file that was already there stays.

## CI

[`ci/github-actions/`](../ci/github-actions/) has a sample GitHub Actions workflow for each
package manager. Copy the one that matches your app's lockfile into `.github/workflows/`; GitHub
does not run them from this package.

| Lockfile            | File to copy                                                |
| ------------------- | ----------------------------------------------------------- |
| `bun.lock`          | [`preview.bun.yml`](../ci/github-actions/preview.bun.yml)   |
| `package-lock.json` | [`preview.npm.yml`](../ci/github-actions/preview.npm.yml)   |
| `pnpm-lock.yaml`    | [`preview.pnpm.yml`](../ci/github-actions/preview.pnpm.yml) |
| `yarn.lock`         | [`preview.yarn.yml`](../ci/github-actions/preview.yarn.yml) |

All four have the same jobs; only the setup, install and run steps differ. They pass `--in-place`:
a CI checkout is already a clean, throwaway copy, so a second copy and install would only cost time. The yarn file uses
`yarn install --immutable` (Yarn 2 and later); for Yarn 1 change it to `--frozen-lockfile`. It
publishes each pull request when it is opened, pushed to or reopened, with the branch name as the
id and the pull request's base branch for the changelog. Pull requests from forks get no secrets,
so it only works for branches in the repo.

Repository secrets it reads:

| Secret                         | Needed                                          |
| ------------------------------ | ----------------------------------------------- |
| `PREVIEW_S3_URL`               | yes                                             |
| `PREVIEW_S3_ACCESS_KEY_ID`     | yes                                             |
| `PREVIEW_S3_SECRET_ACCESS_KEY` | yes                                             |
| `PREVIEW_S3_REGION`            | no, default `us-east-1`                         |
| `EXPO_TOKEN`                   | only for `--environment` (an Expo access token) |

Without EAS variables, drop the `expo/expo-github-action` step, `EXPO_TOKEN` and `EAS_ENVIRONMENT`.

### Run by hand

Each workflow also has a `workflow_dispatch` trigger, for publishing any branch, or removing a
preview, without a pull request. Run it from the Actions tab
([GitHub's guide](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/manually-running-a-workflow)). Its inputs:

| Input         | Values                                      | Meaning                                                       |
| ------------- | ------------------------------------------- | ------------------------------------------------------------- |
| `action`      | `publish` (default), `unpublish`            | Which job runs                                                |
| `id`          | any, optional                               | The preview id. Empty means the branch the run was started on |
| `platform`    | `all` (default), `android`, `ios`           | Publish only                                                  |
| `environment` | `preview` (default), or any EAS environment | Passed as `--environment`. Empty means no `--environment`     |

A dispatched publish counts the changelog from the repository's default branch. A pull request
run always uses `--environment preview`.

### Unpublish on close (optional)

When a pull request closes, merged or not, the `unpublish` job removes its preview, published with
the same environment, from every build's list. Another environment's copy of the id stays. The job is optional. To keep previews after close, do one of these in your copy of
the workflow:

- remove `closed` from the trigger's `types` (a dispatch can still unpublish)
- delete the `unpublish` job
- change the job's condition to `if: false`

The last two also turn off unpublishing by dispatch.

Then remove previews by hand with `preview unpublish <id>`, and delete the files no preview uses
any more with `preview prune`.

## Layout

```
<slug>/index.json                            every native build and its previews, for people
<slug>/index/<platform>/<key>.json           what one native build can run; the app reads this
<slug>/previews/<platform>/<key>/<id>.json   one preview's manifest: files, changelog, versions
<slug>/files/<sha256>                        bundle and image blobs, shared between previews
```

`<slug>` is the app's Expo slug, so apps that share a bucket never see each other's previews. The
CLI reads it from the app config; the app gets it from the config plugin, which bakes it into the
build (or from the `slug` option, beside `buildKey`, without the plugin). A build with neither reads
nothing and says so. `withPrefix` in `src/services/s3/s3.service.ts` adds it to every key, so
`publish`, `unpublish` and `prune` all stay inside the folder, and the keys stored in the lists stay
relative to it. A bucket URL that still ends in a folder keeps working: the slug goes inside it,
as `<folder>/<slug>/...`. The folder is no longer needed.

`<key>` is `version-1.0.0` or `fingerprint-<hash>`. Every manifest and index entry also records the
compatibility setting, the app version and the native fingerprint, so `index.json` can group builds
by version whichever setting made them.

0.1.0 wrote the same files without the slug folder. When the app finds no list for its build in
the folder (missing, or refused to a key limited to the folder), it reads the one outside, and
downloads those previews' manifests and files from there too (`withoutSlug` on the entry, set by the
app, never written). The first publish for that build under the slug makes a new list, and the app
reads only that one from then on, so old previews have to be published again. The CLI never writes,
unpublishes or prunes outside the folder.

Both lists are read, changed and written back only if nobody wrote in between (`If-Match` on the
ETag, or `If-None-Match: *` for a new file). A clash reads again and retries, so two publishes at
once both end up listed. `unpublish` leaves files in place; `prune` deletes the ones no manifest uses.
