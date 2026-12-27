# @axonpack/expo-device-insights notes

Scope: this package only. One note per area, and **each one owns its own feature status**: what is
built, what is not, and what never will be. There is no combined list anywhere; a second copy would
only disagree with these.

| Note                               | Covers                                                          |
| ---------------------------------- | --------------------------------------------------------------- |
| [readings.md](./readings.md)       | Battery, volume, network, screen time, app usage and media time |
| [permissions.md](./permissions.md) | Usage access and notification access                            |
| [sharing.md](./sharing.md)         | The foreground service, forwarding notifications and the tick   |
| [testing.md](./testing.md)         | The unit tests and the example app                              |

## How to edit an area note

- **Features first**, as a checklist: `- [x]` for shipped, `- [ ]` for not built yet. One
  plain-English line each, no sub-lists, no paragraphs.
- **Describe a feature from the outside**: what someone using the package gets. No file names, no
  function or option names, and no explanation of how it works. That belongs in the prose below the
  checklist and in the code comments.
- **Prose after the checklist** carries the design: how it works, and the decisions that constrain
  it. Why, not what.
- **Won't do goes last**, for what the platform makes impossible. No checkboxes there, because nothing in
  it is waiting to be built. Move a line there instead of deleting it, so the reason survives. If
  something becomes possible, move it back up as `- [ ]`.
- **A feature belongs to exactly one note.** If two notes would list it, one of them is wrong.
- New work goes in the note for its area; only a genuinely new surface earns a new note, and a new
  note earns a row in the table above.

The writing rules that apply to every note in the repo, and how the symlinks under
`notes/@axonpack/` work, are in
[the repo's notes guide](https://github.com/axonpack/axonpack/blob/main/notes/README.md).
