import { useContext, useMemo } from "react";

import { ConfigContext } from "../../components/preview-provider/preview-provider.component";
import { previewItems } from "../../utils/previews/preview-items.util";
import {
  devServersSetup,
  previewsConfigured,
} from "../../utils/config/config.util";
import {
  previewsStore,
  usePreviewsState,
} from "../../stores/previews/previews.store";

/** The list and its actions, for the built-in list or a screen of your own. */
export function usePreview() {
  const config = useContext(ConfigContext);
  if (!config)
    throw new Error("usePreview needs a <PreviewProvider> above it.");
  const state = usePreviewsState();
  const lists = useMemo(() => previewItems(state), [state]);
  return useMemo(
    () => ({
      ...state,
      ...lists,
      enabled: config.enabled,
      previewsConfigured: previewsConfigured(config),
      devPreviewServers:
        config.enabled && devServersSetup(config.devPreviewServers).enabled,
      refresh: () => previewsStore.refresh(config),
      // `key` names another build's copy of the id; left out, this build's.
      download: (id: string, key?: string | null) =>
        previewsStore.download(config, id, key),
      switchTo: (id: string | null, key?: string | null) =>
        previewsStore.switchTo(config, id, key),
      remove: (id: string, key?: string | null) =>
        previewsStore.remove(id, key),
      removeIncompatible: () => previewsStore.removeIncompatible(),
    }),
    [state, lists, config],
  );
}
