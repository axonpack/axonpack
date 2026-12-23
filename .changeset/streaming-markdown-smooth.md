---
"@axonpack/streaming-markdown": minor
---

- **Smooth streaming**: `smooth` shows the text a few words at a time at a steady pace (30 words a second, or `{ rate }`) instead of in bursts, and fades each new word in (`{ fade }` sets the milliseconds, `false` turns it off). A backlog of more than a second is cleared in about a second.
- `onStreamingEnd` is called once when `streaming` has turned false and every word is shown.
- The word fade and `fadeIn` stay off while the system Reduce Motion setting is on.
