import {
  type PreviewConfig,
  currentPlatform,
  resolveBuildKey,
} from "../../utils/config/config.util";
import { runningPreviewId } from "../../utils/previews/running.util";
import {
  nativeModule,
  scriptUrl,
  selectedPreviewId,
} from "../native/native.service";
import {
  readLocalPreview,
  writeLocalPreviewNow,
} from "./local-previews.service";

type ErrorHandler = (error: unknown, isFatal?: boolean) => void;
type ErrorUtilsLike = {
  getGlobalHandler(): ErrorHandler;
  setGlobalHandler(handler: ErrorHandler): void;
};

let watching = false;

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/**
 * A preview made for another build can fail long after it started, which the native fallback
 * doesn't see: it only covers a start that never mounted. So while one runs, a fatal JS error
 * marks its download crashed, with the message, and clears the choice, so the next launch is the
 * default bundle. The app's own handler runs after, as it would have anyway. This build's own
 * previews are left alone.
 */
export async function watchOtherBuildCrash(
  config: PreviewConfig,
): Promise<void> {
  const platform = currentPlatform();
  const native = nativeModule();
  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (watching || !platform || !native || !errorUtils) return;
  const state = native.state();
  const folder = runningPreviewId({
    activeId: selectedPreviewId(state),
    loaded: state.loaded,
    scriptUrl: scriptUrl(),
  });
  if (!folder) return;
  const local = await readLocalPreview(folder, platform);
  if (!local || local.key === resolveBuildKey(config)) return;
  watching = true;
  const previous = errorUtils.getGlobalHandler();
  errorUtils.setGlobalHandler((error, isFatal) => {
    if (isFatal) {
      // Nothing here may throw in place of the app's own handler.
      try {
        native.select(null, null);
        writeLocalPreviewNow({
          ...local,
          crash: { message: messageOf(error), at: new Date().toISOString() },
        });
      } catch {}
    }
    previous(error, isFatal);
  });
}

/** For tests. */
export function resetCrashWatch(): void {
  watching = false;
}
