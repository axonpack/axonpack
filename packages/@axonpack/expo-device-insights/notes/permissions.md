# Permissions

Getting the user's consent for screen time and app usage.

- [x] Check whether usage access is on
- [x] Open Android's usage access screen
- [x] A hook that reads usage access again when the user comes back from Settings
- [x] Declare only the permissions the readings need, without `QUERY_ALL_PACKAGES`

## What the design turns on

**Android never asks in a pop-up for usage access.** The user has to turn it on in a system screen,
so the package only opens the screen and reports the result. The app explains why before it opens
it.

**Nothing reads without consent.** Without usage access, the usage reader returns null.

**App names resolve with a `queries` entry** for launcher apps, which needs no broad package
permission on Android 11 and later.

## Won't do

- **Grant usage access from code.** The platform only lets the user do it.
- **Read other apps' notifications, or run a background service.** Those exist to watch someone,
  and this package only reads the device's own state.
