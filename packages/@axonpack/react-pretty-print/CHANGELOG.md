# @axonpack/react-pretty-print

## 0.2.0

### Minor Changes

- 25783b7: - `CodeHighlight` accepts fence names such as `js`, `ts`, `py`, `sh` and `yml` as `language`
  - New `resolveLanguage()` export turns a name or alias into a supported language, `plain` if unknown
  - New `jsx` language

## 0.1.3

### Patch Changes

- 83cb09a: - **Agent skill from axonpack/skills**: the README's install line now uses `npx skills add axonpack/skills`

## 0.1.2

### Patch Changes

- 7b21efb: - **Docs on axonpack.dev**: the npm homepage links to the docs at axonpack.dev

## 0.1.1

### Patch Changes

- 2588d90: - **The text behind a copy action**: a JSON tree's copy menu items now carry what they copy, for a host that does the copying itself

## 0.1.0

### Minor Changes

- - **JSON and XML viewers** — expand and collapse any value or document, with a preview on every closed node
  - **Syntax highlighting for 38 languages** — JavaScript and TypeScript through YAML, SQL, diffs and logs
  - **One implementation for React and React Native** — pass in your own container, text and pressable components; a web set ships with the package
  - **Search across all three views** — matching runs are painted, and only the branches holding a match open
  - **Match case, whole word and regular expression** search modes
  - **Node actions** — expand or collapse a subtree, or copy any value as formatted JSON
  - **130 palettes**, or write your own from a flat set of colour roles
  - **Minified source is re-indented** before it is shown, and that can be turned off
