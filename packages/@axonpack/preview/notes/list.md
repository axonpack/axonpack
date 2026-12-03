# List

The ready-made list QA uses in the app, and the hook that says what runs.

- [x] A header card for what runs now: its name, its address, what kind it is, and whether it is the default
- [x] The rest of the facts for a bug report behind Show details: branch, id, environment, app version and build, commit, platform and build key
- [x] One action back to the default, from a preview or a picked server: the default Metro in a debug build, the built-in bundle in a release build
- [x] Errors in plain words in a snackbar, with Retry and Dismiss, and the fix for the Android emulator
- [x] Each published preview with its state, environment, changelog, who published it and when, its size and one main action
- [x] A download that stopped partway shows as paused, with how far it got and Resume
- [x] Rows of chips that scroll sideways instead of wrapping
- [x] Says previews aren't set up, with no error, when the app has no bucket URL
- [x] Light and dark, a theme written by hand, or the palette the app gives expo-devtools
- [x] Every piece of text can be changed
- [x] Styled and extended like any list: its style, its padding, and the app's own header and footer
- [x] A hook that returns what the header card shows, for a banner or badge of the app's own
- [x] Draws without a FlatList, for a React Native DevTools tab, and Add a host types in one too
- [x] Shown as a Preview tab in expo-devtools, when the app passes this package's config through its
      preview support
- [x] `usePreviewListData` and the row and host rules as functions, so another screen (expo-devtools'
      desktop panel) shows the same rows, hints and buttons as the list
- [x] Previews published for other builds, one card per id and build, never merged by id
- [x] One policy for how strictly a build must match: this build only, the same or newer app version (the default), or any
- [x] Other builds the policy runs under Other builds, older ones faded under Older builds
- [x] A warning to say yes to before the first download or switch of another build's preview in a run
- [x] Unpublished downloads stay runnable where their build is allowed, and Delete asks first
- [x] A preview made for another build that crashes while it runs is marked Crashed, with the error
- [x] Show details says when the running preview was made for another build
- [ ] A link from a Crashed card to the crash in expo-devtools

A listed preview with a partial folder of its current revision (`partialBytes`, read into the
store's `partial` on refresh and after each download) is `paused`, unless that revision is already
downloaded. Its progress is the bytes on disk over the entry's size, and its button, labelled
`resume`, runs the same download. It also offers Delete, even with nothing downloaded, since
`deleteLocalPreview` clears the preview's partial folders for this platform along with its
download. Under the bar, while downloading or paused, a line says `42% · 26.6 MB of 63.3 MB`.

The whole list is one FlatList with a header, so it can sit in a screen, a tab or a modal without a
scroll view around it. The rows are built by a pure function, which is what the tests cover.

The hook is the one source of truth for what runs. The header card and the example's banner both
read it, so they can't disagree. What runs is read from what native says it loaded, not from what
was chosen, so a preview that could not start shows the default bundle running.

The expo-devtools palette is typed by its shape only, so this package does not depend on
expo-devtools. Only light and dark are built in.

expo-devtools shows this list in its panel and in its React Native DevTools tab. A tab there is
drawn from a renderer that sees no scroll position or layout, so a FlatList draws its first rows and
stops, and a controlled `TextInput` throws when typed into. `virtualized={false}` maps the rows into
a plain ScrollView instead, and the Add a host field is uncontrolled, cleared by mounting a new one.

## Other builds

Two builds can publish the same id: CI names a preview after its branch, and a branch with two pull
requests (into `development` and into `preview`) is built with two EAS environments, and with
`fingerprint` compatibility the two target branches give two fingerprints. So an item is (id, build
key), never just the id. This build's own come from `index/<platform>/<key>.json` as before. Other
builds are found through the bucket's `index.json`, which `publish` and `unpublish` already keep in
step (`syncRootVersion`): the app keeps the versions of its platform and compatibility setting,
reads each one's list, and tags every entry with the `key` it came from (`fetchOtherBuilds`). Nothing
new is written to the bucket. A failed read of either only leaves those sections empty.

`compatibility` decides how previews match a build; `compatibilityPolicy` decides how strictly that
match is enforced, the same way in both modes and in debug and release builds. People expect
`newer` to mean "newer key", and in fingerprint mode a key has no order, so the docs page
(`docs/content/docs/preview/compatibility.mdx`) answers that with a worked table for each mode. `strict` is the old
behaviour: other builds are not read, and downloads for them sit under Incompatible, delete-only,
with Delete all. `newer` (the default) runs another build's preview when the app version, then the
build number, recorded in its entry is the same as this app's or newer (`compareBuilds`, part by
part as numbers). It reads the entry, never the key, so it works with fingerprints too, which can't
be put in order. `any` runs every build's. Runnable ones go under Other builds, the rest under
Older builds, faded with no actions, or Delete for a download. The default changed what an app on
0.6 saw; `strict` gives the old list back. The first heading reads This build only when another
build is listed. An earlier draft had one option per mode; it never shipped, and one option that
works the same in both is simpler to explain.

`previewItems` builds the items and the `sections`; `buildAllowed` is the same check the store makes
before a download or a switch, so an app calling the store directly can't run a build the config
doesn't allow. Running, Active, Broken, partial downloads and progress are all keyed by the
download's folder, which is the id for this build's copy and `<id>~<key>` for another build's (see
[storage.md](./storage.md)), so one copy never marks the other. The row passes the key to its
actions only for another build, so an app's own `onDownload(id)` calls stay as they were.

The header card takes the running preview's id, title and build from its list item, and when the
list has none (the `strict` policy keeps other builds' downloads out of the items, and the first
render comes before the downloads are read) from the download's own record. The id is never the
folder: without either it is what comes before `~` (`idOfFolder`).

While a preview runs, the list is drawn by the preview's own JS, so a preview published with an
older version of this package shows that version's list, folder name and all. Testing this needs
a preview published with the new version, not only a build of the app with it.

The warning is an `Alert`, asked once per JS run (`confirm.service.ts`). Deleting a download the
bucket no longer lists asks too, once the bucket has answered, since it can't be downloaded again.

A crash while another build's preview runs is caught in JS, not native: the native fallback only
sees a start that never mounted. `watchOtherBuildCrash` wraps `ErrorUtils`' global handler once the
provider mounts, only when the running download's key is not this build's. A fatal error writes
`crash` into the download's record (synchronously, through `writeSync` on Expo 58 and `write`
before it, since the app may be gone before a promise settles) and calls `select(null, null)`, then
hands the error to the app's own handler. The list shows Crashed with the message. A new download
or switching to it again clears it.

Every label from 0.1.0 is still accepted. The ones no longer shown are marked deprecated, and
`backToBase` and `status` still show when an app sets them and not their new names.
