---
"@axonpack/preview": minor
---

- **Previews from other builds**: the list shows previews published for other native builds, one card per build, with a `build:` chip naming the build each was made for
- **`compatibilityPolicy`**: `compatibility` decides how a preview matches a build, and this new option decides how strictly that match is enforced: `"strict"`, `"newer"` or `"any"`
- **Same or newer builds run by default**: with `"newer"`, previews from another build made from the same or a newer app version are under Other builds and can run. Older ones are under Older builds, faded. It reads the app version on each preview, so it works with fingerprints too
- **A change from 0.6**: set `compatibilityPolicy: "strict"` to list only this build's previews, as before
- **A warning first**: the first download or switch of a preview made for another build asks you to confirm
- **Same id, two builds**: a branch published for two builds or environments shows both copies, each with its own Download, Switch and Delete, and one never replaces the other on the device
- **Crashed**: a preview made for another build that crashes while it runs is marked Crashed with the error, and the next start loads the default bundle
- **Show details names the build**: the header card says when the running preview was made for another build
- **Safer delete**: deleting a download that is no longer published asks first
- **Every copy in `preview list`**: one row per published copy, so the same id from two environments or builds is two rows, each with its own time and builds. `--json` has one line per row too
- **Fits your terminal**: `preview list` and the unpublish checklist use the terminal's width, and a long id moves to the end so PUBLISHED and ENV stay in view
- **Unpublish one copy**: `preview unpublish <id> --environment <env>` or `--key <key>` removes only that copy, and a ticked checklist row removes only its own copy
- **Sample workflows**: closing a pull request removes only the copy published with its environment
- **New labels**: for the new sections, the warning, the `build:` chip and Crashed, all of them changeable
- **Needs a rebuild**: running a preview made for another build needs a new native build of the app
