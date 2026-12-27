# Permissions

Getting the user's consent for the private readings.

- [x] Check whether usage access and notification access are on
- [x] Open Android's usage access screen
- [x] Open Android's notification access screen
- [x] Declare only the permissions the readings need, without `QUERY_ALL_PACKAGES`

## What the design turns on

**Android never asks in a pop-up for these.** The user has to turn each on in a system screen, so the
package only opens the screen and reports the result. The app explains why before it opens it.

**Nothing reads without consent.** Without usage access, the usage reader returns null. Without
notification access, the listener is never bound by the system, so no notification is forwarded.

**App names resolve with a `queries` entry** for launcher apps, which needs no broad package
permission on Android 11 and later.

## Won't do

- **Grant either access from code.** The platform only lets the user do it.
- **Read usage or notifications in secret.** Sharing always shows a notification.
