# Testing

Checking the package without a phone.

- [x] Unit tests for the unavailable case and for passing every native answer through
- [x] An example app that shows every reading, live status through the hook, storage and the usage access button
- [ ] Unit tests for the Kotlin readers

## What the design turns on

**The JavaScript is the only logic that runs without a device.** The unit tests replace the native
module with a fake, so they check the fallbacks and the pass-through, not Android's answers.

**The example app is the real check.** It runs on a phone or an emulator and shows what each reader
returns.

## Won't do

- **Fake Android's usage data in JavaScript.** A fake would test itself.
