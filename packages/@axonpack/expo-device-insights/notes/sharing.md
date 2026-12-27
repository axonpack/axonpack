# Sharing

Keeping the readings going while the app is in the background.

- [x] Start and stop sharing, with the notification's title and text set by the app
- [x] An ongoing notification the user cannot swipe away while sharing is on
- [x] Forward notifications other apps post, skipping ongoing, empty, summary and the app's own
- [x] Keep up to 50 notifications that arrive while JavaScript is not running
- [x] A tick every 15 minutes, and the service restarted if the system stopped it
- [x] The sharing choice survives the app being killed
- [ ] Send a snapshot while the app process is dead

## What the design turns on

**The user can always see it.** The foreground service is what keeps the process alive, and its
notification is what tells the user. The wording comes from the app so it can be translated.

**The tick tells JavaScript, it does not run it.** Encryption and sending live in the app's
JavaScript, so a tick with no JavaScript running is skipped. A headless task would change that, and
nothing needs it yet.

**Android 12 and later refuse a foreground start from the background.** After a reboot or a kill,
the service comes back the next time the user opens the app.

## Won't do

- **Hide the notification.** It is the point of the design.
- **Tick more often than 15 minutes.** It is the least Android allows for a background job.
