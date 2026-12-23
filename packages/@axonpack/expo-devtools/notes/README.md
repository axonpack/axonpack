# @axonpack/expo-devtools — notes

Scope: this package only. One note per area, and **each one owns its own feature status** — what is
built, what is not, and what never will be. There is no combined list anywhere; a second copy would
only disagree with these.

| Note                                                                   | Covers                                                     |
| ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| [core.md](./core.md)                                                   | The client, the gate, the launcher button, theming         |
| [network.md](./network.md)                                             | Requests from fetch, XHR and a WebView                     |
| [console.md](./console.md)                                             | Captured logs, and the prompt                              |
| [storage.md](./storage.md)                                             | Keys and values in the stores you register                 |
| [query.md](./query.md)                                                 | Queries and mutations in the app's TanStack Query cache    |
| [performance.md](./performance.md)                                     | Frame rate, memory, startup, stalls                        |
| [crash.md](./crash.md)                                                 | The four capture tiers and the report sheets               |
| [debug.md](./debug.md)                                                 | Blocking and crashing a thread on purpose                  |
| [navigation.md](./navigation.md)                                       | The screens the app moved through, and moving it from here |
| [redux.md](./redux.md)                                                 | The actions a Redux store reduced, and dispatching one     |
| [zustand.md](./zustand.md)                                             | Changes to Zustand stores, and setting a value             |
| [supports.md](./supports.md)                                           | Supports for other packages: preview, Redux and Zustand    |
| [cli-tab.md](./cli-tab.md)                                             | The queries made with the CLI, and the replies they got    |
| [agent-cli.md](./agent-cli.md)                                         | Reading the devtools from a terminal, for agents and you   |
| [react-native-devtools.md](./react-native-devtools.md)                 | The panel again, inside React Native DevTools              |
| [devtools-console-plan.md](./devtools-console-plan.md)                 | Console in the DevTools tab, built, not yet walked         |
| [devtools-tab-storage-plan.md](./devtools-tab-storage-plan.md)         | Storage in the DevTools tab, built, not yet walked         |
| [devtools-performance-plan.md](./devtools-performance-plan.md)         | Performance in the DevTools tab, built, not walked         |
| [devtools-crashes-plan.md](./devtools-crashes-plan.md)                 | Crashes in the DevTools tab, built, not yet walked         |
| [database.md](./database.md)                                           | SQLite tables, rows and queries, and why not Storage       |
| [file-system.md](./file-system.md)                                     | The app's folders and files, and previewing them           |
| [performance-landscape.md](./performance-landscape.md)                 | Research: what other performance tools measure             |
| [react-native-performance-apis.md](./react-native-performance-apis.md) | Research: the platform surface underneath                  |

## How to edit an area note

- **Features first**, as a checklist: `- [x]` for shipped, `- [ ]` for not built yet. One
  plain-English line each, no sub-lists, no paragraphs.
- **Describe a feature from the outside** — what someone using the package gets. No file names, no
  function or option names, and no explanation of how it works. That belongs in the prose below the
  checklist, in the code comments, and in `logs/`.
- **Prose after the checklist** carries the design: how it captures what it captures, and the
  decisions that constrain it. Why, not what.
- **Won't do goes last**, for what the platform makes impossible. No checkboxes there — nothing in
  it is waiting to be built. Move a line there instead of deleting it, so the reason survives. If
  something becomes possible, move it back up as `- [ ]`.
- **A feature belongs to exactly one note.** If two notes would list it, one of them is wrong.
- New work goes in the note for its area; only a genuinely new surface earns a new note, and a new
  note earns a row in the table above.

The writing rules that apply to every note in the repo, and how the symlinks under
`notes/@axonpack/` work, are in
[the repo's notes guide](https://github.com/axonpack/axonpack/blob/main/notes/README.md).
