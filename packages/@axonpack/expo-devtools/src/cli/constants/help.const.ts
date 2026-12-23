const APP_FLAGS = `App flags (only needed when more than one app runs. See devtools apps --help)
  --app <slug>        the app's Expo slug, as \`devtools apps\` shows it
  --device <text>     part of the device name, any case
                      DEVTOOLS_APP and DEVTOOLS_DEVICE set these two for every call
  --port <n>          look on this Metro port only (default: RCT_METRO_PORT, 8081 to 8090
                      and every port a node process listens on)
  --force             attach to an app that can't share its debugger (React Native below
                      0.86, or Expo started headless) when metro.config.js has no
                      withDevtools to ask through its DevTools window. It closes that window`;

const QUERY_FLAGS = `Query flags (the same for every topic)
  --grep <text>       rows holding this text in any value, bodies included; or '/regex/i'
  --where <clause>    <field><op><value>. Ops: = != > >= < <= ~ !~ (~ is "contains", or a
                      /regex/). = and ~ ignore case. a,b,c means any of them. <field>? means
                      it has a value. Repeat --where to AND them
  --since <time>      30s, 10m, 2h, 1d or an ISO time, on the device's clock
  --until <time>
  --limit <n>         rows to print (default 50)
  --after <id>        only rows newer than this one, oldest first. Poll with the "# next:" line
  --before <id>       only rows older than this one. Page with the "# more:" line
  --sort <field>      -<field> for descending (default: newest first, no cursors when sorted)
  --fields <a,b,c>    columns to print (default: the topic's own). A wrong name lists them all.
                      Dot paths work here and in --where: --fields id,response.status
                      row-bytes is every row's size in bytes, on every topic, for --fields,
                      --where and --sort (network's own size is the response's bytes)
  --count             print only how many rows match
  --exists            print nothing; exit 0 when a row matches, 1 when none does
  --context <n>       with --grep: a match column with the field and n characters each side
                      of the first hit, in place of the row's columns
  --max-chars <n>     cut every string at n characters, marked ...[+<rest> chars]
  --max-bytes <n>     stop the reply at n bytes (8192 unless --full), ending in "# truncated:"
  --group-by <field>  how many rows have each value, most first
  --full              strings whole, not cut at 2 KB
  --json              JSON lines, with no # lines
  --out <file>        write the reply whole to a file instead of printing it`;

const OUTPUT = `Output
  Tab-separated, with a header row. "#" lines are a summary or a cursor. "-" is an empty value.
  Values in the app are redacted as the app's devtools config says, and authorization, cookie
  and set-cookie are always masked.

Exit codes
  0  ok
  1  an "error:" reply (bad flag, unknown topic or field, no such row), or no reply in 5 s,
     or no row matches --exists
  2  no app found, several apps match, the app has no devtools agent, or it needs --force`;

const BRIEF = `devtools: read and change what @axonpack/expo-devtools recorded in a running app.
Run as npx @axonpack/expo-devtools <command> (or npx devtools <command> in the app's folder).

  devtools apps                       the apps on Metro. Pass --app <name> when several run
  devtools topics                     what can be queried, with row counts (--full: what a row is)
  devtools <topic> --count            how many rows, then narrow with --where, --grep, --since
  devtools <topic> --fields a,b       a list, newest first, 50 rows (--limit). "# more:" pages on
  devtools get <topic> <id>           one row. --pick a,b or --shape to read less
  devtools get <topic> --where x=y    the newest row that matches, with no id
  devtools <topic> <action> ...       act: network override|block|send|replay, context call

Replies stop at 8 KB (--max-bytes <n>, or --full). Exit 0 ok, 1 error, 2 no app.
More: devtools --help, devtools help <topic>.

Examples
  devtools network --where state=error --fields id,url,code
  devtools get network --where state=error --pick url,response`;

const MAIN = `devtools: read what @axonpack/expo-devtools recorded in a running app

Run it as \`npx devtools <command>\` in the app's project folder. In a monorepo, or outside the
app's folder, \`npx devtools\` can miss the local install and fetch an unrelated npm package named
\`devtools\`; \`npx @axonpack/expo-devtools <command>\` always runs this one. With bun, yarn or
pnpm: \`bunx devtools\`, \`yarn devtools\`, \`pnpm exec devtools\`.
Needs Node 22 or newer, the app open in a dev build or Expo Go, and \`expo start\` running.

Usage
  devtools apps                  the apps running on Metro, and whether they have devtools.
                                 Run it first. It also says how to pick one when several run
  devtools topics                what you can query in the app, with row counts
  devtools <topic> [flags]       a topic's rows, newest first
  devtools get <topic> <id>      one row, whole. With --where or --grep in place of the id: the
                                 newest row they match, so a list and a get are one call
  devtools <topic> <action> ...  change something in the app: mock or block a request, send
                                 one from the app. See devtools network --help
  devtools context call <name>   call a function the app exposed to the Console tab's > prompt.
                                 See devtools context --help
  devtools preview <action> <id> switch, download or delete previews, with @axonpack/preview.
                                 See devtools preview --help
  devtools <command> --help      more on one command, also devtools help <command>

Narrow before you read: every line printed costs an agent tokens. Go topics, then --count or
--exists, then a list with --where, --fields and --limit, then get <id> --shape and --pick for
the one part you need. --grep <text> --context 40, --max-chars and --max-bytes keep replies small.
Ask for the field you need, never the whole row.

\`ai-usage\` is the old name of the \`cli\` topic. It still works, but it is deprecated.

${QUERY_FLAGS}

${APP_FLAGS}

${OUTPUT}

Examples
  devtools apps
  devtools topics
  devtools network --where state=error --since 10m   requests that failed (4xx, 5xx, no answer)
  devtools network --grep timeout --fields id,method,url,error
  devtools network --group-by code
  devtools network --where state=error --exists     exit code 0 if any request failed
  devtools network --grep token --context 40
  devtools network --sort -row-bytes --fields id,url,row-bytes --limit 5
  devtools console --where 'level=error,warn' --limit 20
  devtools console --after <id from "# next:">     what is new since the last call
  devtools get network <id> --full
  devtools storage --grep token --app my-app --device pixel
  devtools network override https://api.example.com/v1/me --status 500 --body '{"error":"down"}'
  devtools network send GET https://api.example.com/v1/me`;

const APPS = `devtools apps: the apps running on Metro, and which one the other commands read

Run it first, to see what the tool can reach. It looks on RCT_METRO_PORT, ports 8081 to 8090
and every port a node process listens on, and prints one row per app and device:
  app       the Expo slug, which --app takes
  name      the app's name
  device    the device name, which --device matches part of
  devtools  the @axonpack/expo-devtools version in the app, "-" without it, "?" when unknown
  metro     the Metro port, which --port takes
  note      why an app can't be queried as is

  --port <n>   look on this Metro port only
  --force      ask the "?" apps too, which closes a DevTools window open on them
  --json       JSON lines

devtools apps itself exits with code 2 only when no app is running.

Choosing an app
  With one app on one device, every command reads it and needs no flags. When more than one
  runs, pick one with these, alone or together:
    --app <slug>      the app column, whole, any case, e.g. --app my-app
    --device <text>   part of the device column, any case, e.g. --device pixel
    --port <n>        only the Metro on this port, e.g. --port 8082
  The same app on two devices needs --device. Two apps on one device need --app. Two Metros,
  such as two worktrees of one app, need --port.

  When the flags leave no app, or more than one, the command stops with exit code 2 and lists
  the flags that pick each app:
    no app matches --app my-app. Running:
      --app other-app --device 'iPhone 16 Pro'  (metro 8081)
    2 apps match. Pick one:
      --app my-app --device 'Pixel 8'  (metro 8081)
      --app my-app --device 'iPhone 16 Pro'  (metro 8082)
  Exit code 2 also comes with these:
    no app found on Metro ...           nothing runs there. Run expo start, open the app, or
                                        pass --port for a Metro on another port
    <app> on <device> has no devtools agent
                                        the app has no <DevtoolsProvider> mounted
    <app> on <device> can't share its debugger ... Pass --force to attach anyway.
                                        React Native below 0.86, or Expo started headless,
                                        with no withDevtools in metro.config.js

  --force attaches anyway. It closes a React Native DevTools window open on that app, so use it
  only when no such window is open or you don't need it.

Examples
  devtools apps
  devtools apps --port 8082 --json
  devtools network --app my-app --device pixel
  devtools console --port 8082 --where level=error`;

const TOPICS = `devtools topics: what you can query in the app

One row per topic: its name, how many rows it holds now ("off" when the app turned it off) and the
actions it takes. --full adds what a row is. Query one with \`devtools <topic>\`, and see a topic's
actions with \`devtools <topic> --help\`.

${APP_FLAGS}

  --full              add the "about" column, what each topic's row is
  --json              JSON lines

Examples
  devtools topics
  devtools topics --full
  devtools topics --app my-app`;

const QUERY = `devtools <topic> [flags]: a topic's rows, newest first

The first line is "# <topic> · <app> · <device> · <n> of <total> match". "# next: --after <id>"
is the cursor for the next poll, and "# more: --before <id>" pages to older rows the limit cut off.

${QUERY_FLAGS}

${APP_FLAGS}

${OUTPUT}

Examples
  devtools network
  devtools network --where 'code>=400' --where 'url~/v1/' --since 10m
  devtools network --where 'method=post,put' --sort -ms --limit 10
  devtools network --where 'error?' --fields id,url,error
  devtools console --where 'level=error' --count
  devtools console --grep '/timed? ?out/i' --json
  devtools navigation --after <id from "# next:">`;

const GET = `devtools get <topic> <id>: one row, as one line of JSON
devtools get <topic> --where <clause> | --grep <text>: the newest row they match, in one call

Strings over 2 KB are cut unless you pass --full. Take the id from a list's id column. A network row
shows its nearest 3 frames and no conditions unless they differ from the defaults; --full gives
the lot.

  --pick <a,b>    only these paths of the row: response.status,request.headers.accept or
                  items[0].id. A list column name works too. A wrong path lists the paths
  --shape         every path with its type and size, and no values. Read it, then --pick
  --max-chars <n> cut every string at n characters, marked ...[+<rest> chars]
  --max-bytes <n> stop at n bytes (8192 unless --full) and end with a "# truncated:" line
  --full          strings whole, and a network row's every frame and its conditions
  --pretty        indented JSON
  --json          no "# " header line
  --out <file>    write it whole to a file instead of printing it

${APP_FLAGS}

Exit code 1 when there is no such row (it may have aged out of the buffer).

Examples
  devtools get network <id>
  devtools get network <id> --shape
  devtools get network <id> --pick code,responseHeaders.content-type
  devtools get network <id> --out response.json
  devtools get crash <id> --full`;

const NETWORK = `devtools network <action> [args] [flags]: change what the app's requests get

Overrides match the exact URL the app requests, scheme and query included. No patterns, no
prefixes: copy the URL from a network row. They apply to fetch and XMLHttpRequest, show in the
Network tab's Overrides view, and last until the app reloads or you remove them.

  override <url>      answer every request to <url> with this response, without the network
    --status <n>          100 to 599 (default 200)
    --body <text>         the response body (default empty)
    --body-file <path>    read the body from a file on this computer instead
    --content-type <type> default application/json
  block <url>         make every request to <url> fail, as if offline
  unoverride <url>    remove the override or block on <url>
  unoverride --all    remove every one
  overrides           list them: url, action, status, type, body size

  send <METHOD> <url> send a request from inside the app, through its own fetch, so it is a row
                      in the network log, overrides and conditions included
    --header 'Name: value'  repeat for more
    --body <text>           or --body-file <path>. Not for GET
    --yes                   needed for any method but GET, HEAD and OPTIONS, since it can
                            change data on the server. The app checks it, not only this CLI
  replay <id>         send a logged request again, as the Sandbox would. The same flags edit it:
                      a --header replaces one of the same name, --body replaces the body. A
                      header the app's redactHeaders config removed goes as [redacted]

send and replay answer with the new row (id, method, code, state, ms, url, error), so
\`devtools get network <id>\` shows the response. Each action shows in \`devtools cli\` and
the CLI tab, marked as an action. A header's value is masked there as in the log.

Exit codes: 0 done, 1 an "error:" reply (bad argument, no such row, --yes missing), 2 no app.

${APP_FLAGS}

Examples
  devtools network override https://api.example.com/v1/me --status 404 --body '{"error":"gone"}'
  devtools network override https://api.example.com/v1/feed --body-file feed.json
  devtools network block https://cdn.example.com/avatar.png
  devtools network overrides
  devtools network unoverride --all
  devtools network send GET https://api.example.com/v1/me --header 'Accept: application/json'
  devtools network send POST https://api.example.com/v1/notes --body '{"text":"hi"}' --yes
  devtools network replay <id> --header 'X-Debug: 1'`;

const CONTEXT = `devtools context call <name> [args] --yes: call a function the app exposed

The names are the ones the Console tab's > prompt has: the app's console.context and what each
support adds. \`devtools context\` lists them, and \`devtools get context <name>\` reads one.
A name can be a dot path, such as preview.status.refresh, and the function runs with the object
before the last dot as \`this\`. Nothing else in the app can be called, and no code is evaluated.

  [args]    JSON. An array is the list of arguments, any other value is the one argument:
            '["pr-7", 2]' is two, '"pr-7"' is one, '[[1, 2]]' is one array. None for no arguments
  --yes     always needed, since a call can change anything the function changes

The reply is "# context · <name> returned" and the value as \`get\` prints it. A promise is
waited for; after 5 s the command stops waiting and the call carries on in the app, where the CLI
tab shows how it ended. Each call shows in \`devtools cli\` and the CLI tab, marked as an action.

Exit codes: 0 done, 1 an "error:" reply (unknown name, not a function, args not JSON, --yes
missing, the function threw or its promise rejected) or still running after 5 s, 2 no app.

${APP_FLAGS}

Examples
  devtools context
  devtools get context preview.status
  devtools context call resetOnboarding --yes
  devtools context call store.dispatch '{"type":"logout"}' --yes
  devtools context call preview.switch '"pr-7"' --yes`;

const PREVIEW = `devtools preview <action> <id> --yes: switch, download or delete previews in the app

Needs the app to pass @axonpack/preview's config to the devtools preview support. \`devtools
preview\` lists what runs now (id now), the dev servers (id host:port) and the previews for this
build, with their status. Each action is a button of preview's list, needs --yes, and is refused
where the list shows no such button.

  switch <id>         restart the app on a dev server or a preview. A preview that isn't on the
                      device yet downloads first
  default             restart the app on its default bundle, as Back to default does
  download <id>       download an available preview, or carry on a paused one from the files
                      already on the device. Waits until it is done
  update <id>         download the new copy of a preview that shows update-available
  delete <id>         delete a download, and what a stopped download left. On the preview the
                      app is set to start, it goes back to the default bundle first
  --yes               always needed, since each action changes the app or the device

switch and default answer first, then the app restarts. download and update wait up to 5 s, then
carry on in the app; \`devtools preview\` shows the status and the CLI tab how it ended.

Exit codes: 0 done, 1 an "error:" reply (no such id, no such button on it, --yes missing, the
download failed) or still downloading after 5 s, 2 no app.

${APP_FLAGS}

Examples
  devtools preview --where kind=preview
  devtools preview switch pr-7 --yes
  devtools preview switch 192.168.1.20:8082 --yes
  devtools preview default --yes
  devtools preview download pr-7 --yes
  devtools preview update pr-7 --yes
  devtools preview delete pr-7 --yes`;

const QUERY_ACTIONS = `devtools query <action> <id> | --where <clause>: act on TanStack Query queries

The tab's buttons, from the CLI. <id> is the id column of \`devtools query\`: the query hash, or
<client>/<hash> when the app has several QueryClients (a bare hash works while only one client
holds it). Each --where acts on every matching query instead, with the query flags' clauses:
\`--where client=auth\`. Mutations are never touched. Give an id or --where, not both.

  refetch      fetch again now, whether or not the data is stale
  invalidate   mark stale, and fetch again the ones a screen is watching
  reset        back to the initial state, and fetch again the ones a screen is watching
  remove       drop from the cache

Each answers "# query · <done> <n> queries" and lists their ids. No match answers 0 and exits 0.
refetch and invalidate don't wait for the fetch: \`devtools query --where status=error\` shows
how it ended. A query held in the tab's Loading or Error state is put back first.

Exit codes: 0 done, 1 an "error:" reply (no such id, an id in several clients, a mutation, a bad
clause, neither or both of id and --where), 2 no app.

${APP_FLAGS}

Examples
  devtools query refetch '["todos"]'
  devtools query invalidate auth/'["session"]'
  devtools query reset --where client=auth
  devtools query remove --where 'status=error' --where 'observers=0'`;

export const HELP = {
  queryActions: QUERY_ACTIONS,
  main: MAIN,
  brief: BRIEF,
  apps: APPS,
  topics: TOPICS,
  query: QUERY,
  get: GET,
  network: NETWORK,
  context: CONTEXT,
  preview: PREVIEW,
};
