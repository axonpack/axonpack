const BUCKET = `Bucket settings (from the shell or CI secrets, or locally in the app's .env.local)
  PREVIEW_S3_URL                 <endpoint>/<bucket>, e.g. http://localhost:9000/previews
  PREVIEW_S3_ACCESS_KEY_ID       the write key
  PREVIEW_S3_SECRET_ACCESS_KEY   its secret
  PREVIEW_S3_REGION              optional, default us-east-1
  Keep the write key out of a committed .env. Each app's previews go in a folder named after
  its slug, so several apps can share one bucket.`;

const PROJECT = `  --project <dir>       the app's root folder (default: the current folder), e.g. apps/mobile`;

const EXIT = `Exit codes: 0 done, 1 failed (the message starts with "preview:").`;

const MAIN = `preview: publish your app's JS as previews that QA switches to in the installed app

Each branch or pull request becomes a preview in your own S3-compatible bucket. The app lists
the previews made for its build and restarts into one, with no native rebuild.

Usage
  preview <command> [options]

Commands
  publish            build this branch's JS bundle and upload it as a preview
  list               show the published previews, with the ids unpublish takes
  unpublish [<id>]   take previews off the app's list, or pick them from a checklist
  prune              delete files in the bucket that no preview uses any more
  start              run Metro and announce it to the app's Dev preview servers list
  help <command>     the help for one command, the same as preview <command> --help

Getting started
  1. Set PREVIEW_S3_URL, PREVIEW_S3_ACCESS_KEY_ID and PREVIEW_S3_SECRET_ACCESS_KEY, in the
     shell or the app's .env.local. See preview publish --help.
  2. Run \`preview publish\` from the app's root. It names the preview after the git branch.
  3. Open the preview list in the app (PreviewList, or the Preview tab in expo-devtools),
     tap Download, then Switch.

Run your package manager's form of the command: npx preview, bunx preview, pnpm exec preview
or yarn preview.

Run \`preview <command> --help\` for details.`;

const PUBLISH = `preview publish [options]: build this branch's JS bundle and upload it as a preview

Use it to put your branch in front of QA, on your computer or from CI. Publishing the same id
again replaces the preview, and the app offers Update.

How it works
  Publish copies the project to a temp folder, installs there with a frozen lockfile and runs
  your eas-build-pre-install and eas-build-post-install scripts once (they see
  EAS_BUILD_PLATFORM=all when both platforms publish). It builds the config plugin's file sets,
  then exports and uploads Android and iOS at the same time. Files the bucket already has are
  skipped. The preview is listed last, so the app never sees half of it. Your folder isn't
  written to, and the copy is deleted in the background. With --in-place there is no copy, no
  install and no eas-build-* scripts, but each file set's own build command still runs.

Usage
  preview publish [--id <id>] [--platform android|ios|all] [options]

Options
  --id <id>             the preview's id (default: the git branch), e.g. task-1
  --title <title>       the name QA sees (default: asked in a terminal, prefilled from the id;
                        not asked in CI), e.g. "Login fix"
  --platform <p>        android, ios or all (default: all), e.g. ios
  --base <branch>       the branch the changelog counts commits from (default: the repo's
                        default branch), e.g. origin/main
  --changelog=<text>    the changelog instead of the commit subjects. Use = when it starts with
                        a dash, e.g. --changelog="- Fixes the login"
  --changelog-file <f>  read the changelog from a file, e.g. CHANGES.md
  --entry-file <path>   the JS entry file (default: Expo's own), e.g. src/main.tsx
  --compatibility <c>   appVersion or fingerprint (default: the config plugin's option),
                        e.g. fingerprint
  --environment <name>  build with this EAS environment's variables, as eas update does, and
                        show its name on the preview (needs eas-cli logged in), e.g. preview
  --in-place            build in this folder: no copy, no install, no eas-build-* scripts
                        (file sets still build). Faster on a clean CI checkout. Run what your
                        scripts do yourself first. Default: off
  --keep-copy           keep the temp copy after publishing, to look inside. Default: off
${PROJECT}

${BUCKET}

Examples
  preview publish                                   first publish, from your computer
  preview publish --id pr-42 --title "Login fix"    from CI, which has no terminal to ask
  preview publish --platform ios                    one platform only
  preview publish --id pr-42 --in-place --environment preview
                                                    from CI on a clean checkout, built in place

It prints each step, an uploading line with how many files are done, a summary such as
"android: 79 files, 12 new, 67 already in the bucket", and the URL of the list it wrote.

Exit codes: 0 done, 1 failed (the message starts with "preview:"), 130 stopped with Ctrl-C,
which deletes the temp copy first unless --keep-copy.`;

const LIST = `preview list [options]: show the published previews, with the ids unpublish takes

Use it to see what is still live before you remove something, or to check that a publish
landed. Each row is one published copy: Android and iOS from one publish share a row, and the
same id published again for another build or EAS environment gets a row of its own. Each row has
its title, its id, when it was published, its environment and where it's listed: the platforms
and build keys whose lists carry it. Newest first.

Usage
  preview list [--platform android|ios|all] [--key <key> | --current] [--json] [--all]

Options
  --platform <p>        only previews listed for android, ios or all (default: all), e.g. ios
  --key <key>           only previews in this build key's list, e.g. version-1.0.0
  --current             only the key this project's build has, made the way publish makes it.
                        With fingerprint compatibility that hashes the native project for each
                        platform, which takes a few seconds. Default: off
  --json                JSON lines, one per row, with the exact published time and each
                        platform and full key. Nothing for no previews. Default: off
  --all                 also show build lists with no previews left (with --json, one
                        {"platform","key","empty":true} line each). Default: off
${PROJECT}

${BUCKET}

Examples
  preview list
  preview list --current
  preview list --platform ios --key version-1.0.0
  preview list --json | jq -r .id

It prints the columns TITLE, ID, PUBLISHED (such as "2 hours ago, 2026-11-30T10:00Z"), ENV,
BRANCH, AUTHOR and LISTED (such as "android+ios version-1.0.0") in the terminal's width (100
columns when it isn't a terminal). When that is too wide, ENV, BRANCH and AUTHOR go first, then
the exact time, then the title is cut. The id never is: one too long to fit moves to the end of the
line instead, so PUBLISHED and ENV stay in view.
It ends with "<n> previews. Remove one with \`preview unpublish <id>\`, ...", or prints
"No previews are published.".

${EXIT}`;

const UNPUBLISH = `preview unpublish [<id>...] [options]: take previews off the app's list

Use it once a pull request is closed or a preview is no longer wanted. Each preview leaves every
build's list and its manifests are deleted. With --environment or --key, only its copies
published with that EAS environment, or for that build, are removed. Its files stay in the bucket
until \`preview prune\`. A copy already downloaded stays on the device, shown as Unpublished.
\`preview list\` shows the ids.

With no id, in a terminal, it shows the published previews as a checklist, one row per published
copy as \`preview list\` shows them. A ticked row removes only the lists that row is on:
  up/down (or k/j)    move
  space               tick or untick the row
  a                   tick all, or untick all when all are ticked
  enter               unpublish the ticked previews, or the row under the cursor when none is
                      ticked (asks first, unless --yes)
  esc or ctrl-c       leave, with nothing removed
Without a terminal (CI, an AI agent) it needs at least one id.

Usage
  preview unpublish [<id>...] [--environment <env>] [--key <key>] [--yes]

Options
  <id>...               the previews to remove, e.g. task-1 pr-42. An id no list has gets a
                        warning, and the others are still removed
  --environment <env>   only the copies published with this EAS environment, e.g. preview.
                        \`none\` means the copies published without one. Needs an id. Default:
                        every environment
  --key <key>           only the copies in this build key's lists, e.g. version-1.0.0. Needs an
                        id. Default: every build
  -y, --yes             don't ask before removing what the checklist ticked. Default: off
${PROJECT}

${BUCKET}

Examples
  preview unpublish                   pick from a checklist
  preview unpublish task-1
  preview unpublish pr-41 pr-42 pr-43
  preview unpublish feat-login --environment development

It prints "unpublished <id> from <list>" for each list (with "(environment <env>)" or
"(build <key>)" after the id when one was given), and "unpublished <n> previews" when it
removed more than one. An id no list has prints "warning: <id> is not published. Run
\`preview list\` to see the published ids." and doesn't fail. Leaving the checklist prints
"Cancelled, nothing was unpublished.".

Exit codes: 0 done, also with an unknown id or after esc, 1 failed (the message starts with
"preview:"), 130 left the checklist with ctrl-c.`;

const PRUNE = `preview prune: delete files in the bucket that no preview uses any more

Use it after unpublishing, to free space. A file stays while any preview, of any build, still
lists it.

Usage
  preview prune

Options
${PROJECT}

${BUCKET}

Examples
  preview prune
  preview unpublish task-1 && preview prune

It prints "pruned <n> files, kept <m>".

${EXIT}`;

const START = `preview start [options] [-- <expo start args>]: run Metro for this worktree and announce it

Use it when you work on several branches at once, each in its own folder with its own Metro. The
app's Dev preview servers list finds each one on the same Wi-Fi and switches to it, with no
address typed in. Needs no bucket settings.

Usage
  preview start [--title <title>] [--ports <from>-<to>] [-- <expo start args>]

Options
  --title <title>       the name the app's list shows (default: asked in a terminal,
                        prefilled from the branch), e.g. "Login fix"
  --ports <from>-<to>   the ports to pick a free one from (default: 8081-8099), e.g. 8090-8099
  -- <args>             everything after -- goes to expo start untouched, e.g. -- --clear
${PROJECT}

How the app finds it
  start picks the first free port in --ports and tells a small registry on this computer, on
  port 19150, about it. While the app's list is open it asks http://<address>:19150/servers on
  every address of its own Wi-Fi network, so the server shows with no address typed in. Once
  Metro answers, start prints its port and this computer's address, which a phone types in
  Add a host when the network sweep doesn't reach it (another network, a VPN).

Examples
  preview start
  preview start --title "Login fix"
  preview start --ports 8090-8099 -- --clear

${EXIT}`;

export const HELP = {
  main: MAIN,
  publish: PUBLISH,
  list: LIST,
  unpublish: UNPUBLISH,
  prune: PRUNE,
  start: START,
};

export type HelpCommand = Exclude<keyof typeof HELP, "main">;
