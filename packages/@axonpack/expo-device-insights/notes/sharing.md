# Sharing

Keeping the readings going while the app is in the background.

- [x] Tell whether the sharing notification is up right now, apart from whether sharing is on
- [x] Start and stop sharing, with the notification's title and text set by the app
- [x] An ongoing notification while sharing is on, which comes back if the user swipes it away
- [x] Forward notifications other apps post, skipping ongoing, empty, summary and the app's own, secret, call and system ones, and one-time codes
- [x] Send a tick early when the battery level moves a lot or the charger changes
- [x] The sharing notification wears the app's own icon, and the app is flagged to Google Play as a monitoring app
- [x] Queue notifications on the phone, up to 200, so they survive the app process dying
- [x] A tick every 15 minutes, and the service restarted if the system stopped it
- [x] The sharing choice survives the app being killed
- [ ] Send a snapshot while the app process is dead

## What the design turns on

**The user can always see it.** The foreground service is what keeps the process alive, and its
notification is what tells the user. The wording comes from the app so it can be translated.

**Notifications are queued before anything else.** The app drains the queue when it can encrypt and
send; a running app only gets a signal that something is waiting.

**The tick tells JavaScript, it does not run it.** Encryption and sending live in the app's
JavaScript, so a tick with no JavaScript running is skipped. A headless task would change that, and
nothing needs it yet.

**Android 12 and later refuse a foreground start from the background.** The service is not sticky,
because a system restart would be refused. The background job restarts it, and otherwise it comes
back the next time the user opens the app.

**Forwarded text is short and filtered.** Titles are cut at 120 characters and text at 300, and the
one-time-code filter only knows English words.

## Won't do

- **Hide the notification.** It is the point of the design.
- **Tick more often than 15 minutes.** It is the least Android allows for a background job.
