# Readings

What the package can read from the phone.

- [x] Battery level and whether the phone is charging
- [x] Media, ring, alarm and notification volume, and the ringer mode
- [x] Wi-Fi, cellular, ethernet, other or no network
- [x] Screen time today and over the last seven days, by hour and by app, with launches per app
- [x] How long audio played today, while sharing is on
- [x] Every reader says it is unavailable instead of throwing on iOS, the web and Expo Go
- [ ] Per-app usage for past days
- [ ] Network name or signal strength

## What the design turns on

**Reading is synchronous where Android is.** Status and media time answer at once. Usage queries the
system's usage log, so it is async.

**Media time is counted, not read.** Android keeps no history of audio playback, so the package
counts it from the playback callback while the sharing service runs. A session that runs past
midnight counts toward the day it ends on.

**Usage is rebuilt from events.** An app already open at midnight counts from its next foreground
event, and on a day the clocks change, the late hours are off by one. Both are small and known.

## Won't do

- **Media time from before sharing started.** Android has no record of it.
- **Anything on iOS.** The system has no API for screen time of other apps or for reading other
  apps' notifications.
