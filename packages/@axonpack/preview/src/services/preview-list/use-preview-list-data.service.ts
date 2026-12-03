import { useContext, useEffect, useMemo } from "react";

import type { PreviewListLabels } from "../../components/preview-list/preview-list.types";
import { ConfigContext } from "../../components/preview-provider/preview-provider.component";
import {
  devPreviewServersStore,
  useDevPreviewServersState,
} from "../../stores/dev-preview-servers/dev-preview-servers.store";
import {
  bucketSettings,
  currentPlatform,
  devServersSetup,
} from "../../utils/config/config.util";
import { describeListError } from "../../utils/preview-list/list-error.util";
import {
  type ListItem,
  buildListItems,
} from "../../utils/preview-list/list-items.util";
import { buildSlug } from "../native/build-info.service";
import { nativeModule } from "../native/native.service";
import { usePreview } from "../previews/use-preview.service";
import { useRunning } from "../previews/use-running.service";

/** What `PreviewList` works out to draw, for a screen that draws it its own way. */
export type PreviewListData = {
  /** The list's rows in order: section headers, hints, servers, hosts, previews, downloads. */
  items: ListItem[];
  /** The list's error banner in words QA can act on, or null. */
  failure: { message: string; hint: string | null; retryable: boolean } | null;
  /** The Metro server the app starts on by default, as host:port, if known. */
  defaultServer: string | null;
  /** The dev servers that answered the last look, as host:port. Null before the first look. */
  alive: string[] | null;
};

/**
 * The state behind `PreviewList`, with the list's rules for which sections, hints and rows it
 * shows. While mounted it looks for dev servers, as the list does while it is on screen. Needs a
 * `<PreviewProvider>` above it.
 */
export function usePreviewListData(labels: PreviewListLabels): PreviewListData {
  const preview = usePreview();
  const local = useDevPreviewServersState();
  const running = useRunning();
  const showLocal = __DEV__ && preview.devPreviewServers;
  // Without the slug the plugin bakes in, other apps' servers can't be told apart, so none are listed.
  const appSlug = buildSlug();
  const config = useContext(ConfigContext);
  const setup = useMemo(
    () => devServersSetup(config?.devPreviewServers),
    [config?.devPreviewServers],
  );
  // Before the watch below, whose first look asks these hosts.
  useEffect(() => {
    if (showLocal) devPreviewServersStore.configure(setup);
  }, [showLocal, setup]);
  useEffect(
    () => (showLocal && appSlug ? devPreviewServersStore.watch() : undefined),
    [showLocal, appSlug],
  );
  const bucketUrl = (config && bucketSettings(config).url) ?? "";

  const items = useMemo(
    () =>
      buildListItems({
        showDevServers: showLocal,
        hasSlug: Boolean(appSlug),
        servers: local.servers,
        devServersError: local.error,
        devServersScanning: local.scanning,
        hosts: local.hosts,
        allowCustomHosts: setup.allowCustomHosts,
        configured: preview.previewsConfigured,
        loading: preview.loading,
        buildKey: preview.buildKey,
        items: preview.items,
        incompatible: preview.incompatible,
        sections: preview.sections,
      }),
    [showLocal, appSlug, local, preview, setup],
  );

  return {
    items,
    failure: preview.error
      ? describeListError(preview.error, {
          bucketUrl,
          platform: currentPlatform(),
          labels,
        })
      : null,
    // What runs now when that is the default, else what native says it starts on.
    defaultServer:
      (running.kind === "default" ? running.hostPort : null) ??
      nativeModule()?.state().defaultServer ??
      null,
    alive: local.alive,
  };
}
