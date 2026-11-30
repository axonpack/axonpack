---
"@axonpack/preview": minor
---

- **One copy for both platforms**: `preview publish` copies the project, installs and runs your `eas-build-pre-install` and `eas-build-post-install` scripts once, and builds each file set once. With both platforms the scripts see `EAS_BUILD_PLATFORM=all`
- **Both platforms publish at the same time**: Android and iOS export and upload side by side. With two platforms the upload progress prints as lines
- **Shared files go up once**: a file both platforms carry, such as a file set's, is uploaded once and counted as new once
- **Faster transfers**: uploads go twelve files at a time and downloads eight
- **Resume a stopped download**: a download that fails or stops keeps the files it finished. The list shows it as `paused` with its progress and a **Resume** button, which fetches only the files still missing. New label `resume`, and `paused` in `statusShort` and `status`
- **How far a download got**: a line under the progress bar, such as `42% · 26.6 MB of 63.3 MB`, while downloading and while paused
- **A failed export names its platform**: `<platform>: expo export:embed failed with exit code <n>`
- **Sample workflows**: their comments say why one job covers every platform, and what `--in-place` leaves out
