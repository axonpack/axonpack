import type { ImageSourcePropType } from 'react-native';

import { withLegacyRedux } from './legacy-redux-config.service';
import { installAgent } from '../agent/services/install-agent.service';
import type { BuiltInThemeId, ThemeConfig } from '../core/constants/theme.const';
import { appLogoStore } from '../core/stores/app-logo.store';
import { devtoolsReadyStore } from '../core/stores/devtools-ready.store';
import { supportsStore } from '../core/stores/supports.store';
import { themeStore } from '../core/stores/theme.store';
import type { DevtoolsSupport } from '../core/types/devtools-support.type';
import { aiUsageStore } from '../features/ai-usage/stores/ai-usage.store';
import { configureRepl } from '../features/console/services/evaluate-expression.service';
import { patchConsole } from '../features/console/services/patch-console.service';
import { configureContextRedaction } from '../features/console/services/redact-context.service';
import { setWebViewConsoleCapture } from '../features/console/services/webview-console-logger.service';
import { consoleLogStore } from '../features/console/stores/console-log.store';
import {
  configureCrashCapture,
  setCrashContext,
} from '../features/crash/services/capture-crash.service';
import { setCrashPopupDetail } from '../features/crash/services/crash-popup.service';
import { disableDefaultLogBox } from '../features/crash/services/disable-logbox.service';
import {
  drainOnce,
  installCrashHandlers,
} from '../features/crash/services/install-crash-handlers.service';
import { crashStore, type CrashRecord } from '../features/crash/stores/crash.store';
import { attachNavigationRef } from '../features/navigation/services/attach-navigation.service';
import { detectRouter } from '../features/navigation/services/detect-router.service';
import { navigationStore, ROOT_CONTAINER } from '../features/navigation/stores/navigation.store';
import type { NavigationMove } from '../features/navigation/stores/navigation.store';
import { installNativeTimingReporter } from '../features/network/services/native-timing.service';
import { observeNitroFetch } from '../features/network/services/nitro-fetch.service';
import { settleBootCapture } from '../features/network/services/boot-capture.service';
import { patchFetch } from '../features/network/services/patch-fetch.service';
import { patchWebSocket } from '../features/network/services/patch-websocket.service';
import { patchXHR } from '../features/network/services/patch-xhr.service';
import { persistNetworkLog } from '../features/network/services/persist-network-log.service';
import { persistNetwork } from '../features/network/services/persist-network.service';
import { setStreamCapture } from '../features/network/services/record-stream-events.service';
import { configureNetworkRedaction } from '../features/network/services/redact-network.service';
import {
  setWebViewSocketCapture,
  setWebViewStreamCapture,
} from '../features/network/services/webview-network-logger.service';
import { networkConditionsStore } from '../features/network/stores/network-conditions.store';
import { networkLogStore } from '../features/network/stores/network-log.store';
import type { NetworkEntry } from '../features/network/stores/network-log.store';
import { startPerformanceCollectors } from '../features/performance/services/performance-collectors.service';
import {
  clearRecordedMarks,
  clearRecordedMeasures,
  recordMark,
  recordMeasure,
  type MarkOptions,
  type MeasureOptions,
} from '../features/performance/services/user-timing.service';
import { performanceStore } from '../features/performance/stores/performance.store';
import {
  DEFAULT_CLIENT_NAME,
  queryStore,
  type NamedQueryClient,
  type QueryClientLike,
} from '../support/tanstack-query/v5/stores/query.store';
import {
  resolveStorageAdapters,
  type StorageAdapterDefinition,
} from '../features/storage/services/define-adapter.service';
import type {
  SQLiteClientLike,
  SQLiteDatabaseRegistration,
} from '../support/sqlite/v3/services/query-sqlite.service';
import { configureSQLiteClear } from '../support/sqlite/v3/services/clear-sqlite-table.service';
import { sqliteStore } from '../support/sqlite/v3/stores/sqlite.store';
import { configureFileDelete } from '../features/file-system/services/delete-file.service';
import type { ExpoFileSystemLike } from '../features/file-system/services/read-file-system.service';
import { fileSystemStore } from '../features/file-system/stores/file-system.store';
import { configureStorageRedaction } from '../features/storage/services/redact-storage.service';
import { storageStore, type StorageEntry } from '../features/storage/stores/storage.store';
import { reduxStore } from '../support/redux/v5/stores/redux.store';
import type { ReduxSupportConfig } from '../support/redux/v5/types/redux.type';

/**
 * The switches name the **kind of traffic**, not the mechanism that carried it. A request is a request
 * whether it went out through `fetch`, through `XMLHttpRequest`, from a JSI client or from inside a
 * page, and someone turning requests off means all of them — the transports are this package's problem
 * and there are already five of them. Every one defaults to `true`.
 */
export type DevtoolsNetworkConfig = {
  /**
   * Plain requests, however they were made: `fetch`, Expo's own fetch, `XMLHttpRequest`, a JSI
   * client, and a page's own requests. Each becomes a row in the Network tab. Defaults to `true`.
   *
   * Off also means no phase timing, since there is nothing to time.
   */
  http?: boolean;
  /**
   * WebSocket connections, the app's own and a page's. The connection is a row in the Network tab
   * and its messages are listed under that row's Events tab. Defaults to `true`.
   */
  websocket?: boolean;
  /**
   * Server-sent event streams and their events, whichever client opened them — a stream is a row in
   * the Network tab and its events are listed under that row's Events tab. Defaults to `true`.
   *
   * The app's own stream is still recognised as one with this off — its endless body has to be, or it
   * would be read as a response — so the row remains and only the events are dropped. A page's stream
   * has no request underneath it that anything here can see, so that one disappears entirely.
   */
  sse?: boolean;
  /**
   * Open the Network tab with recording paused, so nothing is logged until the record button in its
   * toolbar is pressed. Defaults to `false`.
   *
   * Interception is still installed either way — this is the pause button's starting position, not
   * a way to keep the patches out of the app.
   */
  disabledByDefault?: boolean;
  /**
   * Header names whose values are replaced with `[redacted]` before a request is stored, matched
   * without regard to case. Nothing downstream sees the real value: not the list, the detail panel,
   * copy, export, the DevTools tab or crash breadcrumbs. Replaying a request from the panel sends the
   * placeholder too.
   *
   * Empty by default, so nothing is redacted until you list it. While `cookie` is in the list, a
   * page's `document.cookie` is redacted as well.
   *
   * ```ts
   * redactHeaders: ['authorization', 'cookie', 'set-cookie']
   * ```
   */
  redactHeaders?: readonly string[];
  /**
   * Your chance to strip anything else sensitive, such as a token in a query string or a body. Runs
   * after `redactHeaders`, each time a row changes, before it is stored. Return the entry, edited or
   * not, or `null` to drop the row. If it throws, the row is dropped.
   *
   * It sees HTTP rows and WebSocket rows, told apart by `kind`. A socket row's URL, protocols, close
   * reason and error pass through it; its frames do not, and neither do a stream's events.
   *
   * ```ts
   * redact: (entry) => ({ ...entry, url: entry.url.replace(/token=[^&]+/, 'token=[redacted]') })
   * ```
   */
  redact?: (entry: NetworkEntry) => NetworkEntry | null;
  /**
   * Keep the overrides, blocks and network conditions (throttling, offline, user agent) across app
   * launches, saved in the store you hand it under the key `axonpack-devtools:network`. Off by
   * default, so they last until the app reloads. While it is on, the Overrides list marks each rule
   * as persisted.
   *
   * It also turns on the Network tab's Preserve log button, on by default. With it on, the newest
   * 200 requests and 200 sockets are saved under `axonpack-devtools:network-log` (bodies cut at
   * 32,000 characters, socket frames and stream events left out) and come back at the next launch,
   * marked as from a previous launch. With it off, nothing is saved.
   *
   * Requests made while the saved rules are read wait for them, up to 1.5 seconds. The adapter
   * needs `setItem`, or nothing is saved.
   *
   * ```ts
   * persist: { adapter: asyncStorageAdapter({ driver: AsyncStorage }) }
   * ```
   */
  persist?: { adapter: StorageAdapterDefinition };
};

/** Everything the Console tab does. Both switches default to `true`. */
export type DevtoolsConsoleConfig = {
  /**
   * Mirror `console.log` / `.warn` / `.error` / `.info` / `.debug` into the Console tab, the app's
   * own and a declared WebView's. Defaults to `true`.
   *
   * The original console keeps working — Metro still gets every call.
   */
  capture?: boolean;
  /**
   * The `>` prompt at the bottom of the Console tab, for evaluating expressions against the running
   * app. Defaults to `true`. Turn it off to ship the log view without a way to execute code.
   */
  repl?: boolean;
  /**
   * Extra values the `>` prompt can reach by name, on top of the app's globals — handy for the
   * things a REPL cannot import for itself, such as a store instance or a helper:
   *
   * ```ts
   * console: { context: { store, resetOnboarding } }
   * ```
   *
   * Empty by default. A support in `supports` can add names of its own, such as `preview`; a name
   * here wins over a support's.
   */
  context?: Record<string, unknown>;
  /**
   * Names and keys whose values the `devtools` CLI's `context` topic shows as `[redacted]`: an
   * exposed name, any segment of a dot path such as `session.token`, and a key at any depth inside
   * a value it prints, in objects, arrays and Maps. A string matches a whole key without regard to
   * case, and a RegExp is tested as written. It covers the topic's list, `devtools get context`,
   * what `devtools context call` returns, and so what the CLI tab logs of them. The `>` prompt is
   * not redacted, since it runs whatever is typed on the device. Empty by default, so nothing is
   * redacted until you list it.
   *
   * ```ts
   * redactKeys: ['session', 'token', /secret/i]
   * ```
   */
  redactKeys?: readonly (string | RegExp)[];
  /**
   * Your chance to strip anything else from a `context` value before it leaves through the CLI.
   * Runs after `redactKeys`, with the name or dot path and the value as the CLI would print it
   * (functions as text, matched keys already `[redacted]`), and the CLI shows what it returns. If
   * it throws, the value shows as `[redacted]`.
   *
   * ```ts
   * redact: (name, value) => (name === 'user' ? { ...(value as object), email: '[redacted]' } : value)
   * ```
   */
  redact?: (name: string, value: unknown) => unknown;
  /**
   * Open the Console tab with recording paused, so nothing is logged until the record button in its
   * toolbar is pressed. Defaults to `false`. The `>` prompt still answers while paused.
   */
  disabledByDefault?: boolean;
};

/**
 * What the Performance tab samples and how much of it it keeps. The defaults are tuned to stay out
 * of the way of the app being measured; raise the thresholds to see less, lower them to see more.
 */
export type DevtoolsPerformanceConfig = {
  /**
   * How often JS heap and system metrics are sampled, in milliseconds. Defaults to `1000`.
   *
   * Each sample crosses into the JS engine to read its heap, so a very short interval makes the
   * profiler part of what it is measuring. A second is enough to watch a leak grow.
   */
  sampleIntervalMs?: number;
  /**
   * Shortest JS-thread block, in milliseconds, that is worth listing as a long task. Defaults to
   * `150`. Anything faster than this is dropped rather than shown.
   */
  longTaskThresholdMs?: number;
  /**
   * Shortest interaction — a tap or key press — in milliseconds that is worth recording, measured
   * from the event to the end of its handling. Defaults to `100`; values below `16` (one frame) are
   * raised to it, since the platform cannot report finer.
   */
  interactionThresholdMs?: number;
  /**
   * Entries kept per series — memory samples, long tasks, interactions, user timings. Defaults to
   * `120`, i.e. two minutes of samples at the default interval. Oldest are dropped first.
   */
  historySize?: number;
  /**
   * Open the Performance tab with recording paused. Defaults to `true` here, unlike the other tabs:
   * the collectors keep a frame loop and an interval running, so they start only when the record
   * button asks for them.
   */
  disabledByDefault?: boolean;
};

/**
 * Crash reporting: which crashes are caught, what the sheet in front of the user looks like, and
 * where records go afterwards. The only part of this package that runs with the devtools off — see
 * `enableWhileDevtoolsDisabled`.
 */
export type DevtoolsCrashConfig = {
  /**
   * Whether crashes are captured at all. Defaults to `true`.
   *
   * Set it to `false` to ship the panel without crash reporting; nothing is installed and the crash
   * sheet never appears.
   */
  enabled?: boolean;
  /**
   * Keep capturing crashes even when the devtools are off — `enabled: false`, which is what a
   * release build usually says. Defaults to `false`.
   *
   * So this flag installs the crash handlers when the client is **constructed**, making it the one
   * deliberate exception to "nothing in this package runs until the provider starts it". Setting it
   * is the consent that start would otherwise have given, and it buys earlier coverage: handlers
   * installed at import catch what is thrown before the provider mounts.
   *
   * On its own it captures **native exceptions only** — the crashes that end the app — and reports
   * them in the compact sheet. An enabled client upgrades it as it starts: the JS tiers install too
   * and the full sheet takes over. It brings nothing else with it either way: no panel, no REPL, no
   * console capture, no request bodies.
   */
  enableWhileDevtoolsDisabled?: boolean;
  /**
   * Which tiers to capture once the devtools have started. All default to `true`.
   *
   * Before that — an app relying on `enableWhileDevtoolsDisabled` alone — only `nativeExceptions`
   * runs whatever these say: the JS tiers report errors the app survived, which is a developer's
   * concern, and the sheet is in front of a user there. A fatal JS error still arrives, because
   * React Native turns it into a native exception on the way to killing the process.
   *
   * **If the app already has a crash reporter — Sentry, Crashlytics — these are the switches that
   * decide who sees what.** The two JS tiers use the same hooks such a reporter does:
   *
   * - `jsErrors` wraps React Native's global handler and passes every error on, fatal or not, so a
   *   reporter installed before this one sees all of them.
   * - `unhandledRejections` takes a single-slot API with nothing to chain to, so whichever of the
   *   two is initialised last wins outright. Turn it off to leave the slot to the reporter.
   * - `nativeExceptions` always chains to the handler that was already installed, so a native crash
   *   reaches every reporter regardless.
   *
   * `onCrash` is the other way round: leave the tiers on and forward each record yourself.
   */
  handlers?: {
    /**
     * `ErrorUtils` global handler — fatal and non-fatal JS errors.
     *
     * Installing it also stops a fatal error from ending the app: React Native is what reports one to
     * the native side, and this handler is what withholds it. Turning the tier off hands that back,
     * so the app crashes the way it would without this package.
     *
     * Defaults to `true`.
     */
    jsErrors?: boolean;
    /**
     * Unhandled promise rejections — the tier that adds the most in a development build, since React
     * Native registers its own tracker only under `__DEV__`.
     *
     * Defaults to `true`.
     */
    unhandledRejections?: boolean;
    /**
     * Uncaught Java/Kotlin and Objective-C exceptions, via the native module. Defaults to `true`,
     * and is the one tier that also runs before `init()` — see `enableWhileDevtoolsDisabled`.
     */
    nativeExceptions?: boolean;
  };
  /**
   * Which sheet that is. Defaults to `'auto'`: the full developer sheet when the devtools are
   * enabled, the compact one when they are not.
   *
   * - `'full'` — the message, the stack and the device under Summary, a Breadcrumbs tab beside it,
   *   and this package's own branding on the header. A debugging tool.
   * - `'compact'` — a plain notice: what broke, when, and Share / Copy / Dismiss. Nothing on it
   *   names this package, and the full record still travels with Share and Copy.
   *
   * Set it explicitly for an internal build that ships the crash sheet but not the panel and still
   * wants the stack on screen.
   */
  popupDetail?: 'auto' | 'full' | 'compact';
  /**
   * Turn off React Native's own LogBox, so a JS error is reported here and nowhere else. Defaults to
   * `false`.
   *
   * This uninstalls LogBox rather than muting it — muting only hides the toasts, and an uncaught
   * error still opens the full-screen red box. Uninstalling takes the **yellow warning toasts with
   * it**: LogBox is one component and the two cannot be separated. Warnings are still captured by
   * the Console tab.
   *
   * Only does anything in development; LogBox is already an empty stub in a release build.
   */
  disableDefaultLogBox?: boolean;
  /**
   * Attach the recent console, network and navigation entries to each record. Defaults to `true`.
   * That trail carries request URLs, screen changes and whatever the app logged, which is a
   * different privacy proposition from a stack trace.
   */
  breadcrumbs?: boolean;
  /**
   * Intended cap on how many breadcrumbs travel with a record.
   *
   * Not honoured yet: the trail is currently everything the Console, Network and Navigation tabs
   * were holding, so setting this changes nothing. Kept because the field is public API.
   */
  maxBreadcrumbs?: number;
  /** How many crash reports the Crash tab keeps, oldest dropped first. Defaults to `25`. */
  maxRecords?: number;
  /**
   * Also write non-fatal records to disk. Off by default: the app survived them, so they are already
   * in the panel, and persisting one means reporting it again at the next launch.
   */
  persistNonFatal?: boolean;
  /**
   * Your chance to strip anything sensitive before a record is stored, written to disk or handed to
   * `onCrash`. Return the record to keep — edited or not — or `null` to drop it entirely. No
   * redaction by default.
   *
   * ```ts
   * redact: (record) => ({ ...record, context: { ...record.context, token: undefined } })
   * ```
   */
  redact?: (record: CrashRecord) => CrashRecord | null;
  /**
   * Called once per crash, after `redact`, with the record that was stored — the hook for forwarding
   * to Sentry, Crashlytics or your own endpoint.
   *
   * It runs inside the crash handler, so keep it cheap and never let it throw: fire the report and
   * return. Not called for a record `redact` dropped.
   */
  onCrash?: (record: CrashRecord) => void;
};

/**
 * The Storage tab. Nothing is discovered automatically, so `adapters` is the whole of what the tab
 * can see; the rest bounds how much it reads, whether it may write and what it redacts.
 */
export type DevtoolsStorageConfig = {
  /**
   * The stores to inspect, built with `asyncStorageAdapter` / `mmkvAdapter` /
   * `secureStoreAdapter` / `defineStorageAdapter`. Nothing is discovered automatically — this
   * package depends on no storage library, so this list is the whole of what the tab can see.
   *
   * ```ts
   * storage: { adapters: [asyncStorageAdapter({ driver: AsyncStorage })] }
   * ```
   *
   * Empty by default, which leaves the Storage tab with nothing to show.
   */
  adapters?: readonly StorageAdapterDefinition[];
  /**
   * @deprecated Ignored. The Storage tab lists every key and reads a value only when its row is on
   * screen, so there is no cap left to set. Kept so a config that sets it still typechecks; it goes
   * in the next major.
   */
  maxKeys?: number;
  /**
   * Make every registered store read-only, so the tab can inspect values but not edit or delete
   * them. Defaults to `false`. An individual adapter's own `readOnly` wins over this.
   */
  readOnly?: boolean;
  /**
   * Keys whose values are replaced with `[redacted]` as they are read, in every registered store.
   * A string matches a whole key without regard to case, and a RegExp is tested as written. Nothing
   * downstream sees the real value: not the list, the detail sheet, copy, export or the DevTools tab.
   *
   * A redacted value can't be edited or deleted from the tab, and an import skips it, so the
   * placeholder is never written back. Empty by default, so nothing is redacted until you list it.
   *
   * The SQLite tab uses this list too: a column whose name matches, and the other columns of a row
   * whose `key` column holds a matching key, show `[redacted]`.
   *
   * ```ts
   * redactKeys: ['authToken', /^session\./]
   * ```
   */
  redactKeys?: readonly (string | RegExp)[];
  /**
   * Your chance to strip anything else sensitive, such as one field of a JSON value. Runs after
   * `redactKeys`, each time a value is read, before it is stored. Return the entry with its `text`
   * changed, the entry as it is, or `null` to hide the key. If it throws, the key is hidden. Only
   * `text` is taken from what it returns, and a changed `text` counts as redacted.
   *
   * A hidden key stays on the list until its value is read. To keep a key off the list entirely,
   * give its adapter a `blacklist`.
   *
   * ```ts
   * redact: (entry) =>
   *   entry.key === 'user' && entry.text
   *     ? { ...entry, text: entry.text.replace(/"token":"[^"]*"/, '"token":"[redacted]"') }
   *     : entry
   * ```
   */
  redact?: (entry: StorageEntry) => StorageEntry | null;
};

/**
 * The SQLite tab. This package does not depend on `expo-sqlite`, so it sees only the databases you
 * hand it here, plus any the Files tab opens, and the tab is hidden until there is at least one.
 */
export type DevtoolsSQLiteConfig = {
  /**
   * What opens a database registered by file name: the `expo-sqlite` namespace (`import * as SQLite
   * from 'expo-sqlite'`) or `NitroSQLite` from `react-native-nitro-sqlite`. A database's own
   * `client` wins over this one. The Files tab's "Open in SQLite tab" uses it too. Unset by default.
   */
  client?: SQLiteClientLike;
  /**
   * The databases to inspect. Give each an open `db`, or a file `name` (plus an optional `path`)
   * that the tab opens with `client` the first time you pick it:
   *
   * ```ts
   * sqlite: {
   *   client: SQLite,
   *   databases: [
   *     { name: 'app.db' },
   *     { name: 'cache.db', path: Paths.cache.uri },
   *     { name: 'legacy.db', db: legacyDb },
   *   ],
   * }
   * ```
   *
   * The tab lists their tables and columns, pages through rows, and runs the SQL you type. That SQL
   * runs as written, writes included, on the app's own connection. Values that `storage.redactKeys`
   * names are shown as `[redacted]`. Empty by default.
   */
  databases?: readonly SQLiteDatabaseRegistration[];
  /**
   * Offer "Clear table", which deletes every row of the open table after a confirm. Defaults to
   * `false`, so the tab never deletes rows unless you turn this on.
   */
  allowClear?: boolean;
};

/**
 * The Files tab. This package does not depend on `expo-file-system`, so it sees only the module you
 * hand it here, and the tab is hidden until you do.
 */
export type DevtoolsFileSystemConfig = {
  /**
   * The `expo-file-system` module, with its `File`, `Directory` and `Paths` API (not `/legacy`):
   *
   * ```ts
   * import * as FileSystem from 'expo-file-system';
   *
   * fileSystem: { module: FileSystem }
   * ```
   *
   * The tab browses the document, cache and bundle folders, and previews a file as an image, as
   * text, or as the hex of its first 8 KB. A file whose name `storage.redactKeys` matches is listed,
   * but its contents are not shown or shared. Unset by default.
   */
  module?: ExpoFileSystemLike;
  /**
   * Offer Delete on a file or folder, after a confirm. Never in the bundle folder. Defaults to
   * `false`, so the tab never deletes anything unless you turn this on.
   */
  allowDelete?: boolean;
  /**
   * Shares a file. React Native's own share sheet takes a file only on iOS, so on Android the tab
   * offers Share only when you pass this, such as `expo-sharing`'s:
   *
   * ```ts
   * share: (uri) => Sharing.shareAsync(uri)
   * ```
   */
  share?: (uri: string) => Promise<unknown>;
};

/**
 * The Query tab. TanStack Query is not a dependency of this package, so the tab sees only the
 * client handed to it here, the same way the Storage tab sees only the stores it was given.
 */
export type DevtoolsQueryConfig = {
  /**
   * Your app's TanStack Query v5 `QueryClient`, the same instance passed to `QueryClientProvider`.
   * The tab lists its queries and mutations as they change, and can refetch, invalidate, reset or
   * remove a query, or hold it in a loading or error state to see how a screen handles it.
   *
   * ```ts
   * query: { client: queryClient }
   * ```
   *
   * Unset by default, which leaves the Query tab out of the panel.
   */
  client?: QueryClientLike;
  /**
   * Several clients, each under a name, for an app that keeps more than one (a feature module with
   * its own defaults, say). The Query tab gets a client dropdown, `devtools query` gets a `client` column,
   * and ids become `<name>/<queryHash>`. Names must be unique. When both this and `client` are set,
   * `clients` wins.
   *
   * ```ts
   * query: { clients: [{ name: 'app', client: appClient }, { name: 'nurse', client: nurseClient }] }
   * ```
   */
  clients?: NamedQueryClient[];
};

/**
 * The Navigation tab: the moves the navigator made, and a hook to strip what they carry. The tab is
 * only there when a router is installed, and it finds Expo Router on its own; a React Navigation app
 * hands its container over with `useDevtoolsNavigation`.
 */
export type DevtoolsNavigationConfig = {
  /**
   * Open the Navigation tab with recording paused, so no move is kept until the record button in its
   * toolbar is pressed. Defaults to `false`. The route on screen is still shown while paused.
   */
  disabledByDefault?: boolean;
  /**
   * Your chance to strip anything sensitive from a move before it is stored: a token in a deep
   * link's params, an OAuth code. Runs on every move, including the route shown as current, so
   * nothing downstream sees the real value: not the history, the tree, copy, export or crash
   * reports. Return the move, edited or not, or `null` to drop it. If it throws, the move
   * is dropped.
   *
   * ```ts
   * redact: (move) =>
   *   move.to?.params && 'token' in move.to.params
   *     ? { ...move, to: { ...move.to, params: { ...move.to.params, token: '[redacted]' } } }
   *     : move
   * ```
   */
  redact?: (move: NavigationMove) => NavigationMove | null;
};

/**
 * @deprecated Add the Redux support instead: `configure()` from
 * `@axonpack/expo-devtools/support/redux/v5` takes the same options. Removed in the next major.
 */
export type DevtoolsReduxConfig = ReduxSupportConfig;

/** The CLI tab: whether it starts recording the queries made with `npx devtools`. */
export type DevtoolsCliConfig = {
  /**
   * Open the CLI tab with recording paused, so no query is kept until the record button in its
   * toolbar is pressed. Defaults to `false`. The CLI can still query the app while it is paused.
   */
  disabledByDefault?: boolean;
};

/** @deprecated Renamed to `DevtoolsCliConfig`, which is the same type. */
export type DevtoolsAiUsageConfig = DevtoolsCliConfig;

/**
 * Everything `<DevtoolsProvider config={...} />` accepts. Every field is optional and the defaults
 * suit most apps — a provider with no config at all captures requests, console output and crashes.
 *
 * The type parameter is inferred from the `themes` you pass; you never write it out.
 */
export type DevtoolsConfig<TThemeName extends string = never> = {
  /**
   * Whether the devtools run at all. Defaults to `true`.
   *
   * This is the production gate, and it is the only one: with it off, `<DevtoolsProvider />` patches
   * nothing, records nothing, draws no launcher button, and `useDevtoolsPanel().show()` opens
   * nothing. Shipping the code is free — the cost is in starting it, and this is what withholds that.
   *
   * ```tsx
   * <DevtoolsProvider config={{ enabled: __DEV__ }}>
   * ```
   *
   * Crash capture is the one thing that can outlive it — see `crash.enableWhileDevtoolsDisabled`.
   */
  enabled?: boolean;
  // `NoInfer` is what closes the set: without it this property is an inference site of its own, so
  // a name that was never registered would widen `TThemeName` rather than fail to compile.
  /**
   * The theme the panel opens on. Accepts a built-in palette id — `'light'`, `'dark'`, `'dracula'`,
   * `'nord'`, `'monokai'`, `'one-dark'`, `'solarized-light'` — or the name of a theme declared in
   * `themes`. An unknown name is a type error. Defaults to `'light'`.
   *
   * The theme picker in the panel header overrides this for the current session; the selection is
   * not persisted.
   */
  defaultTheme?: BuiltInThemeId | NoInfer<TThemeName>;
  /**
   * Custom themes, keyed by the name shown in the panel's theme picker. A theme patches a built-in
   * palette rather than defining every colour:
   *
   * ```ts
   * themes: { midnight: { base: 'dark', colors: { accent: '#a78bfa' } } }
   * ```
   *
   * A name declared here becomes a valid value for `defaultTheme`.
   */
  themes?: Record<TThemeName, ThemeConfig>;
  /** The Network tab: which kinds of traffic are captured, and whether it starts recording. */
  network?: DevtoolsNetworkConfig;
  /** The Console tab: log capture, the `>` prompt, and what that prompt can reach. */
  console?: DevtoolsConsoleConfig;
  /** The Performance tab: sampling rate, what counts as slow, and how much history is kept. */
  performance?: DevtoolsPerformanceConfig;
  /** The Storage tab: which stores it can see. Nothing is inspected until you register one here. */
  storage?: DevtoolsStorageConfig;
  /** The Query tab: the TanStack Query client it reads. Nothing is shown until you pass one. */
  query?: DevtoolsQueryConfig;
  /** The SQLite tab: which databases it can see. Hidden until you register one here. */
  sqlite?: DevtoolsSQLiteConfig;
  /** The Files tab: the `expo-file-system` module it browses. Hidden until you pass one. */
  fileSystem?: DevtoolsFileSystemConfig;
  /** The Navigation tab: whether it starts recording, and what it strips from a move. */
  navigation?: DevtoolsNavigationConfig;
  /**
   * @deprecated Add the Redux support to `supports` instead: `configure()` from
   * `@axonpack/expo-devtools/support/redux/v5` takes the same options. Until the next major this key
   * still works, by adding that support for you. A Redux support in `supports` wins over it.
   */
  redux?: DevtoolsReduxConfig;
  /** Crash reporting: which crashes are caught, what the sheet shows, and where records go. */
  crash?: DevtoolsCrashConfig;
  /** The CLI tab: whether it starts recording. */
  cli?: DevtoolsCliConfig;
  /**
   * @deprecated Renamed to `cli`, along with the tab. It still works, and `cli` wins when both are
   * set.
   */
  aiUsage?: DevtoolsCliConfig;
  /**
   * Tabs for other packages, one per entry, each from a support module's `configure()`. A support
   * can put a provider around the app, add a tab to the panel and a panel to React Native DevTools,
   * a topic to the `devtools` command line tool, and names to the Console tab's `>` prompt.
   * One support per package: with two versions of one, the first is used and the other is logged
   * with `console.error`.
   *
   * Read once, like the rest of this config. Unlike the rest, a support's provider goes around the
   * app with `enabled: false` too, since the package it supports may need it on every start. Its tab
   * shows only while the devtools run. Unset by default: no extra tabs.
   */
  supports?: DevtoolsSupport[];
  /**
   * Your app's logo, shown at the left of the panel header. Takes what `<Image source>` takes, such
   * as `require('./assets/icon.png')` or `{ uri }`. Defaults to the axonpack logo.
   */
  logo?: ImageSourcePropType;
};

let started = false;

export const supportTwice = (title: string) =>
  `The devtools config has two ${title} supports in \`supports\`. The first one is used and the ` +
  'other is ignored. Keep only the one for the installed version of its package.';

/**
 * Configures and starts everything: installs the network and console patches, attaches the crash
 * handlers and brings the panel up. `<DevtoolsProvider />` calls this as it renders and nothing else
 * does, which is why the package exports no `init` of its own.
 *
 * Idempotent, and it reads the config **once**: the patches are global and go in one time, so a
 * config object rebuilt on a later render changes nothing. A no-op with `enabled: false`, apart from
 * the crash capture that asked to outlive it.
 */
export function startDevtools<TThemeName extends string = never>(
  config?: DevtoolsConfig<TThemeName>
) {
  if (started) return;
  started = true;
  // Before the `enabled` gate: the providers go around the app with the devtools off too. An id
  // twice, such as two versions of one support, keeps the first, since two providers of one package
  // would fight over it.
  const enabled = config?.enabled ?? true;
  // The deprecated `redux` key becomes the Redux support. Off, it costs nothing: the Redux support
  // has no provider, so there is nothing it would need to wrap.
  const { supports, error: reduxError } = enabled
    ? withLegacyRedux(config?.supports ?? [], config?.redux)
    : { supports: config?.supports ?? [], error: undefined };
  const isFirstOfId = (support: DevtoolsSupport, i: number) =>
    supports.findIndex(({ id }) => id === support.id) === i;
  supportsStore.setSupports(supports.filter(isFirstOfId));
  appLogoStore.setLogo(config?.logo ?? null);

  const {
    http: captureHttp = true,
    websocket: captureSockets = true,
    sse: captureStreams = true,
    disabledByDefault: networkStartsPaused = false,
    redactHeaders,
    redact: redactNetwork,
    persist: persistNetworkTo,
  } = config?.network ?? {};
  const {
    capture: captureConsole = true,
    repl: enableRepl = true,
    context: replContext,
    redactKeys: consoleRedactKeys,
    redact: redactConsole,
    disabledByDefault: consoleStartsPaused = false,
  } = config?.console ?? {};
  const {
    sampleIntervalMs = 1000,
    longTaskThresholdMs = 150,
    interactionThresholdMs = 100,
    historySize = 120,
    disabledByDefault: performanceStartsPaused = true,
  } = config?.performance ?? {};
  const {
    adapters: storageAdapters,
    readOnly: storageReadOnly,
    redactKeys: storageRedactKeys,
    redact: redactStorage,
  } = config?.storage ?? {};
  const { disabledByDefault: navigationStartsPaused = false, redact: redactNavigation } =
    config?.navigation ?? {};
  const cliStartsPaused =
    config?.cli?.disabledByDefault ?? config?.aiUsage?.disabledByDefault ?? false;
  const {
    enabled: crashEnabled = true,
    enableWhileDevtoolsDisabled: crashSurvivesDisabled = false,
    handlers: crashHandlers,
    popupDetail: crashPopupDetail = 'auto',
    disableDefaultLogBox: turnOffLogBox = false,
    breadcrumbs: crashBreadcrumbs = true,
    maxRecords: maxCrashRecords = 25,
    persistNonFatal = false,
    redact: redactCrash,
    onCrash,
  } = config?.crash ?? {};

  /**
   * Crash capture is the only part of this package that can run with the devtools off, so it is the
   * only thing here with a gate of its own.
   *
   * `panelAvailable` says whether a devtools panel is coming up, which is simply whether this is the
   * start call rather than the factory-time one. The factory cannot know the provider is about to
   * mount, so it takes the cautious side of every choice — native tier only, compact sheet — and the
   * start upgrades it.
   */
  function initCrashCapture(panelAvailable: boolean) {
    if (!crashEnabled) return;
    if (!panelAvailable && !crashSurvivesDisabled) return;

    crashStore.setMaxRecords(maxCrashRecords);
    crashStore.setEnabled(true);
    setCrashPopupDetail(
      crashPopupDetail === 'auto' ? (panelAvailable ? 'full' : 'compact') : crashPopupDetail
    );
    configureCrashCapture({
      /**
       * Belt to the handler braces below. The JS handlers are not installed at all until the client
       * starts, but `DevtoolsErrorBoundary` calls `captureCrash` directly — it is a component the app
       * mounts, not a handler we install — so the policy has to live here too.
       */
      jsTiers: panelAvailable,
      breadcrumbs: crashBreadcrumbs,
      persistNonFatal,
      redact: redactCrash,
      onCrash,
    });
    // With the devtools off, only the tier that ends the app is installed — see `handlers`. Each
    // tier installs at most once, so the start call adds the JS ones rather than doubling up.
    installCrashHandlers({
      jsErrors: panelAvailable && (crashHandlers?.jsErrors ?? true),
      unhandledRejections: panelAvailable && (crashHandlers?.unhandledRejections ?? true),
      nativeExceptions: crashHandlers?.nativeExceptions ?? true,
    });

    // The factory-time path may never be followed by a start, so its drain has to happen here —
    // there is no console to wait for in a build with no panel, and a record left on disk would be
    // reported at some arbitrary later launch instead. The start drains after the console records.
    if (!panelAvailable) drainOnce();

    if (turnOffLogBox) {
      // Installed after the handlers, so an error thrown while they were going in still reaches the
      // red box — this is the window where nothing of ours is listening yet.
      disableDefaultLogBox();
    }
  }

  /**
   * Registering a palette patches nothing and starts nothing — it fills a lookup that only a render
   * reads. Doing it here rather than in the start is what lets the crash sheet honour `defaultTheme`
   * in a build where `enabled` is off.
   */
  if (config?.themes) themeStore.register(config.themes);
  if (config?.defaultTheme) themeStore.setDefaultId(config.defaultTheme);

  if (!enabled) {
    settleBootCapture(false);
    // The one subsystem allowed to run with the devtools off, and the flag is the opt-in for it.
    if (crashSurvivesDisabled) initCrashCapture(false);
    return;
  }

  // First among the subsystems, so the handlers are already listening if anything below throws.
  initCrashCapture(true);

  configureNetworkRedaction({ headers: redactHeaders, redact: redactNetwork });
  settleBootCapture(true);
  networkLogStore.setEnabled(true);
  if (networkStartsPaused) networkLogStore.setPaused(true);
  if (persistNetworkTo) {
    persistNetwork(persistNetworkTo.adapter);
    persistNetworkLog(persistNetworkTo.adapter);
  }
  if (captureHttp) {
    // Every transport a request can leave by, which is what one switch over requests has to mean.
    patchFetch();
    patchXHR();
    // Before the app's first request on purpose: on Android the phase listener goes in by
    // replacing React Native's OkHttp client factory, and that client is built once, on first use.
    installNativeTimingReporter();
  }
  if (captureSockets) patchWebSocket();
  // One observer carries both of that client's kinds, so it is told which of them are wanted
  // rather than being attached or not.
  observeNitroFetch({ http: captureHttp, websocket: captureSockets });
  // The page's own of each, which no patch above can see: a page runs in its own engine.
  setWebViewSocketCapture(captureSockets);
  setWebViewStreamCapture(captureStreams);
  setStreamCapture(captureStreams);
  if (captureConsole || enableRepl) consoleLogStore.setEnabled(true);
  if (consoleStartsPaused) consoleLogStore.setPaused(true);
  if (captureConsole) patchConsole();
  // A page's console, which no patch above can see. The flag lives over there because
  // `useDevtoolsWebView` reads it without a client — see `setWebViewConsoleCapture`.
  setWebViewConsoleCapture(captureConsole);

  // After the console is recording, not with the handlers: a crash from the last run writes a
  // console row as well as a report now, and draining before this point threw that row away.
  drainOnce();
  configureRepl(enableRepl, replContext, supportsStore.getSupports());
  configureContextRedaction({ keys: consoleRedactKeys, redact: redactConsole });

  performanceStore.setHistorySize(historySize);
  performanceStore.setEnabled(true);

  if (performanceStartsPaused) performanceStore.setPaused(true);

  startPerformanceCollectors({
    sampleIntervalMs,
    longTaskThresholdMs,
    interactionThresholdMs,
  });

  configureStorageRedaction({ keys: storageRedactKeys, redact: redactStorage });
  if (storageAdapters?.length) {
    storageStore.setAdapters(
      resolveStorageAdapters(storageAdapters, { readOnly: storageReadOnly })
    );
  }
  storageStore.setEnabled(true);

  const queryClients = config?.query?.clients?.length
    ? config.query.clients
    : config?.query?.client
      ? [{ name: DEFAULT_CLIENT_NAME, client: config.query.client }]
      : [];
  const uniqueClients = queryClients.filter(
    ({ name }, i) => queryClients.findIndex((other) => other.name === name) === i
  );
  if (uniqueClients.length < queryClients.length) {
    console.error('@axonpack/expo-devtools: query.clients names must be unique, repeats ignored.');
  }
  if (uniqueClients.length > 0) queryStore.setClients(uniqueClients);

  // Only when enabled, so a release build never holds the handle, and the tab stays hidden there.
  if (config?.sqlite?.databases?.length || config?.sqlite?.client)
    sqliteStore.setDatabases([...(config.sqlite.databases ?? [])], config.sqlite.client);
  configureSQLiteClear(config?.sqlite?.allowClear === true);
  if (config?.fileSystem?.module)
    fileSystemStore.setFileSystem(config.fileSystem.module, config.fileSystem.share);
  configureFileDelete(config?.fileSystem?.allowDelete === true);

  navigationStore.setRedaction(redactNavigation);
  navigationStore.setEnabled(true);
  if (navigationStartsPaused) navigationStore.setPaused(true);
  const router = detectRouter();
  if (router) {
    navigationStore.setRouterKind(router.kind);
    // Expo Router keeps its container ref in a module singleton, so the start can attach it here.
    // A React Navigation app hands its ref over through `useDevtoolsNavigation` instead. Read
    // lazily: the ref does not exist until the router's root has mounted.
    const getContainerRef = router.getContainerRef;
    if (getContainerRef) {
      attachNavigationRef(
        {
          get current() {
            return getContainerRef()?.current ?? null;
          },
        },
        ROOT_CONTAINER,
        'expo-router'
      );
    }
  }

  if (cliStartsPaused) aiUsageStore.setPaused(true);
  installAgent();

  // Loud on purpose, after the console patch: the Metro terminal, LogBox and the Console tab all show
  // it, as well as the support's own tab.
  supports.forEach((support, i) => {
    if (!isFirstOfId(support, i)) console.error(supportTwice(support.title));
    else if (support.error) console.error(support.error);
  });
  if (reduxError) console.error(reduxError);

  // Last, so the launcher button appears only once there is a working panel behind it. Anything
  // above throwing leaves the overlay hidden, which is the honest outcome.
  devtoolsReadyStore.markReady();
}

/** Test-only; the patches themselves are not undone, so this is for the gate tests alone. */
export function resetDevtoolsStart() {
  started = false;
}

/**
 * The imperative half of the package, for the things a panel cannot do for you: naming a span you
 * want timed, attaching context to a crash, reading a log from code. A module-level object rather
 * than something the provider hands out, because every store behind it is a singleton already:
 *
 * ```ts
 * import { devtools } from '@axonpack/expo-devtools';
 *
 * devtools.mark('checkout:start');
 * ```
 *
 * Nothing on it does anything until a provider has started with `enabled: true`, so call sites need
 * no guard of their own.
 */
export const devtools = {
  /**
   * Records a named point in time, shown under User timing in the Performance tab. The app's own
   * equivalent of `performance.mark`.
   *
   * ```ts
   * devtools.mark('checkout:start');
   * ```
   */
  mark(name: string, options?: MarkOptions) {
    recordMark(name, options);
  },
  /**
   * Records a named duration, shown under User timing in the Performance tab. Takes two marks, or
   * an options object with explicit `start` / `end` / `duration` values:
   *
   * ```ts
   * devtools.measure('checkout', 'checkout:start', 'checkout:done');
   * devtools.measure('checkout', { duration: 820 });
   * ```
   *
   * With no start given, the mark of the same name is used; with no end, now. Passing `start`,
   * `end` and `duration` together throws, since the three can disagree.
   */
  measure(name: string, startOrOptions?: string | MeasureOptions, endMark?: string) {
    recordMeasure(name, startOrOptions, endMark);
  },
  /** Drops recorded marks — the one named, or all of them when called with no name. */
  clearMarks(name?: string) {
    clearRecordedMarks(name);
  },
  /** Drops recorded measures — the one named, or all of them when called with no name. */
  clearMeasures(name?: string) {
    clearRecordedMeasures(name);
  },
  /**
   * Extra keys attached to every crash record from here on — user id, current route, feature
   * flags. Empty until you call this.
   *
   * Each call **replaces** the whole context rather than merging into it; pass `null` to clear it.
   *
   * ```ts
   * devtools.setCrashContext({ userId: user.id, route: 'checkout' });
   * ```
   */
  setCrashContext,
  /** The captured requests, for reading or clearing them from code. */
  networkLogStore,
  /** The Network tab's conditions — offline, throttling, user agent — settable from code. */
  networkConditionsStore,
  /** The captured console entries, for reading or clearing them from code. */
  consoleLogStore,
  /** The registered stores and the keys last read from them. */
  storageStore,
  /** The moves the navigator made and the route on screen, for reading or clearing them from code. */
  navigationStore,
  /**
   * The actions the Redux store reduced, for reading or clearing them from code.
   *
   * @deprecated Use `useSupport()` from `@axonpack/expo-devtools/support/redux/v5`. Removed in the
   * next major.
   */
  reduxStore,
  /** The crash records held in memory, for reporting or clearing them from code. */
  crashStore,
};
