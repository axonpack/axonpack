# Readings

What the package can read from the phone.

- [x] Battery level and whether the phone is charging
- [x] Low power mode, thermal state and screen brightness
- [x] Free and total storage
- [x] An event with the new status when the battery, power mode, thermal state, network, ringer (Android) or brightness (iOS) changes
- [ ] An event for volume changes
- [x] A hook that keeps the status current in a component
- [x] Media, ring, alarm and notification volume, and the ringer mode
- [x] Wi-Fi, cellular, ethernet, other or no network
- [x] Screen time today and over the last seven days, by hour and by app, with launches per app, leaving out the home screen
- [x] Battery, power mode, thermal state, brightness, storage, media volume and network on iOS
- [x] Every reader says it is unavailable instead of throwing where the platform has no API, on the web and in Expo Go
- [ ] Per-app usage for past days
- [ ] Network name or signal strength

## What the design turns on

**Reading is synchronous where the platform is.** Status answers at once. Usage queries the
system's usage log, so it is async.

**Usage is rebuilt from events.** One pass over the last seven days' events gives both today and
the week, so the two always agree. On a day the clocks change, the late hours are off by one.

## Won't do

- **Screen time and app usage on iOS.** Only apps with Apple's FamilyControls entitlement can see
  them, and a general-purpose package shouldn't need it.
- **Ringer switch and the ring, alarm and notification volumes on iOS.** iOS has no public API for
  them.
