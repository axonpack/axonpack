import { useContext, useMemo, useSyncExternalStore } from "react";

import { ConfigContext } from "../../components/preview-provider/preview-provider.component";
import { DEFAULT_LABELS } from "../../constants/preview-list/theme.const";
import type { PreviewListLabels } from "../../components/preview-list/preview-list.types";
import {
  devPreviewServersStore,
  useDevPreviewServersState,
} from "../../stores/dev-preview-servers/dev-preview-servers.store";
import { currentPlatform } from "../../utils/config/config.util";
import type { Compatibility, Platform } from "../../utils/previews/layout.util";
import type { DevServerHost } from "../../utils/dev-preview-servers/hosts.util";
import {
  type BundleKind,
  type Running,
  bundleKind,
  displayHostPort,
  hostPortOf,
  kindLabel,
  runningLabel,
  sameServer,
  serverOnline,
} from "../../utils/previews/running.util";
import {
  buildApp,
  buildCompatibility,
  buildKey,
} from "../native/build-info.service";
import { nativeModule } from "../native/native.service";
import {
  type PreviewFiles,
  filesCheck,
  previewFilesPath,
  subscribeFilesCheck,
} from "./preview-files.service";
import { usePreview } from "./use-preview.service";
import { localFolder } from "./local-previews.service";
import { useRunning } from "./use-running.service";

/** Everything the list's header card shows, for a banner, badge or debug screen of your own. */
export type PreviewStatusInfo = {
  /** What runs now, as `useRunning()` returns it. */
  running: Running;
  /** A server picked in the list, a preview, or the default bundle. */
  kind: Running["kind"];
  /** Where it comes from, which picks the header's kind chip. */
  bundleKind: BundleKind;
  /**
   * The header's headline: the preview's title, a `preview start` server's title, "Default" for the
   * Metro the app starts on, any other server's address, or the kind's name.
   */
  title: string;
  /** The running preview's id; null for a server or the default bundle. */
  id: string | null;
  /** The running preview's or the server's branch, when known. */
  branch: string | null;
  /** A server's `host:port`, with loopback shown as localhost; null for a preview or built in. */
  address: string | null;
  /** One sentence for what runs, such as "Expo server, localhost:8081". */
  label: string;
  /** The default bundle runs: nothing picked, or what was picked is what the app starts on anyway. */
  isDefault: boolean;
  /**
   * Whether the server the app runs from answers: false once a look for dev preview servers did
   * not find it, true when it did. Null when no server runs (a preview, or built into the app),
   * before the first look since the list opened, and with dev preview servers off.
   */
  online: boolean | null;
  /** The app looks through every port for dev preview servers now: on open, on refresh, every 30 s. */
  scanning: boolean;
  /**
   * Where the app looks for dev preview servers, each `built-in`, from the app's config, or added on
   * the device. Empty until the first look.
   */
  hosts: DevServerHost[];
  /** The running preview's EAS environment, author, full commit and ISO publish date. */
  environment: string | null;
  author: string | null;
  commit: string | null;
  publishedAt: string | null;
  /** This build as installed. Nulls on a native side older than this JS. */
  app: {
    name: string | null;
    version: string | null;
    buildNumber: string | null;
    platform: Platform | null;
  };
  /**
   * Set when the running preview was published for another native build: that build's key, app
   * version and build number. Null for this build's previews, and when no preview runs.
   */
  builtFor: { key: string; appVersion: string; buildNumber: string } | null;
  /** How this build is matched with previews, and the key it lists them under. */
  compatibility: { mode: Compatibility | null; key: string | null };
  /**
   * Which copy of each file set in the preview config's `files` is in use, by name, as
   * `usePreviewFiles(name)` returns it. Empty without `files`.
   */
  files: Record<string, PreviewFiles>;
  /**
   * A bucket URL is set. False when `s3Config.url` is left out, empty or blank: the app reads
   * nothing from a bucket, and the list says previews are not set up.
   */
  previewsConfigured: boolean;
  /** The previews list is loading, and the last thing that went wrong with it. */
  loading: boolean;
  error: string | null;
  /** A preview is chosen (even one that could not load) or a server is picked (even one that did not answer). */
  canGoBack: boolean;
  /** Restarts on the default bundle, clearing the chosen preview and the picked server. */
  backToDefault: () => Promise<void>;
  /** Asks the bucket again, and looks for dev preview servers when they are on. */
  refresh: () => Promise<void>;
};

/**
 * What runs now and the build it runs in. Needs a `<PreviewProvider>` above it. `labels` names
 * the kinds in `title` and `label`, the list's defaults otherwise.
 */
export function usePreviewStatus(
  labels?: Partial<PreviewListLabels>,
): PreviewStatusInfo {
  const preview = usePreview();
  const config = useContext(ConfigContext);
  const found = useRunning();
  const { alive, scanning, hosts } = useDevPreviewServersState();
  const words = { ...DEFAULT_LABELS, ...labels };
  const item =
    found.kind === "preview"
      ? ([...preview.items, ...preview.sections.flatMap((s) => s.items)].find(
          (i) => i.folder === found.folder,
        ) ?? null)
      : null;
  // A download the list has no item for still has the entry saved with it.
  const local =
    found.kind === "preview"
      ? (preview.local.find((p) => localFolder(p) === found.folder) ?? null)
      : null;
  const entry = item?.entry ?? local?.entry ?? null;
  const runningKey = item?.key ?? local?.key ?? null;
  const buildKeyNow = preview.buildKey ?? buildKey();
  const otherBuild = Boolean(
    runningKey && buildKeyNow && runningKey !== buildKeyNow,
  );
  const running: Running =
    found.kind === "preview" && entry
      ? {
          ...found,
          title: entry.title || found.title,
          key: runningKey,
          otherBuild,
        }
      : found;
  const kind = bundleKind(running);
  const server = running.kind === "preview" ? null : running.server;
  const address =
    running.kind !== "preview" && running.hostPort
      ? displayHostPort(running.hostPort)
      : null;
  // Only `preview start` names a server. Metro knows just the app's name, which every server of
  // the app shares, so any other goes by its role (the Metro the app starts on) or its address.
  const title =
    running.kind === "preview"
      ? running.title
      : server?.announced
        ? server.title
        : running.kind === "default" && address
          ? words.defaultServerTitle
          : (address ?? kindLabel(kind, words));
  const showLocal = __DEV__ && preview.devPreviewServers;
  // A picked server that did not answer as the app started left the default running, and the next
  // start tries it again. Going back to default forgets it. Picking the default Metro changes nothing.
  const native = showLocal ? nativeModule()?.state() : undefined;
  const pickedAt = native?.localServer ? hostPortOf(native.localServer) : null;
  const picked =
    pickedAt !== null &&
    !(native?.defaultServer && sameServer(pickedAt, native.defaultServer));
  // What runs changes only with a restart. `ready` changes once, when the start's check settles.
  const check = useSyncExternalStore(subscribeFilesCheck, filesCheck);
  const files = useMemo(
    () =>
      Object.fromEntries(
        Object.keys(config?.files ?? {}).map((name) => [
          name,
          previewFilesPath(name, config!),
        ]),
      ),
    [config, check],
  );

  return {
    running,
    kind: running.kind,
    bundleKind: kind,
    title,
    id: running.kind === "preview" ? running.id : null,
    branch:
      (running.kind === "preview" ? entry?.branch : server?.branch) || null,
    address,
    label: runningLabel(running, words),
    isDefault: running.kind === "default",
    online: serverOnline(running, alive),
    scanning,
    hosts,
    environment: entry?.environment || null,
    author: entry?.author || null,
    commit: entry?.commit || null,
    publishedAt: entry?.publishedAt || null,
    builtFor:
      entry && runningKey && otherBuild
        ? {
            key: runningKey,
            appVersion: entry.appVersion,
            buildNumber: entry.buildNumber,
          }
        : null,
    app: { ...buildApp(), platform: currentPlatform() },
    compatibility: {
      mode: buildCompatibility(),
      key: preview.buildKey ?? buildKey(),
    },
    files,
    previewsConfigured: preview.previewsConfigured,
    loading: preview.loading,
    error: preview.error,
    canGoBack: Boolean(preview.activeId) || running.kind === "local" || picked,
    backToDefault: () => preview.switchTo(null),
    refresh: async () => {
      await Promise.all([
        preview.refresh(),
        showLocal ? devPreviewServersStore.refresh() : null,
      ]);
    },
  };
}
