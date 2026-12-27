# Readings

What the package can read from the phone.

- [x] Battery level and whether the phone is charging
- [x] Media, ring, alarm and notification volume, and the ringer mode
- [x] Wi-Fi, cellular, ethernet, other or no network
- [x] Screen time today and over the last seven days, by hour and by app, with launches per app, leaving out the home screen
- [x] Every reader says it is unavailable instead of throwing on iOS, the web and Expo Go
- [ ] Per-app usage for past days
- [ ] Network name or signal strength

## What the design turns on

**Reading is synchronous where Android is.** Status answers at once. Usage queries the
system's usage log, so it is async.

**Usage is rebuilt from events.** One pass over the last seven days' events gives both today and
the week, so the two always agree. On a day the clocks change, the late hours are off by one.

## Won't do

- **Anything on iOS.** The system has no API for the screen time of other apps.
