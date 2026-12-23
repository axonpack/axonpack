---
"@axonpack/expo-devtools": patch
---

- CPU readings are timed by a monotonic clock read in the same native call as the counters, so changing the phone's clock no longer skews them. Needs a native rebuild
