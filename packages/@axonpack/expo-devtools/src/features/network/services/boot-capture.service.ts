import { installNativeTimingReporter } from './native-timing.service';
import { patchFetch } from './patch-fetch.service';
import { patchWebSocket } from './patch-websocket.service';
import { patchXHR } from './patch-xhr.service';
import { networkLogStore } from '../stores/network-log.store';

let booted = false;

/**
 * Puts the network patches in before the provider renders, so a request made while the app's modules
 * load is a row too. The same patches `startDevtools` installs, which are idempotent, so the start
 * that follows finds them in place. Nitro is left out: its library keeps its own early entries and
 * the start replays them.
 */
export function startBootCapture() {
  if (booted) return;
  booted = true;
  networkLogStore.setEnabled(true);
  patchFetch();
  patchXHR();
  installNativeTimingReporter();
  patchWebSocket();
}

export function didBootCapture() {
  return booted;
}

/**
 * What the start does with rows recorded before it ran. The config was not known then, so they were
 * kept raw: with the devtools off they are dropped, and otherwise they go through the redaction the
 * config just set up.
 */
export function settleBootCapture(devtoolsEnabled: boolean) {
  if (!booted) return;
  if (devtoolsEnabled) networkLogStore.reapplyRedaction();
  else {
    networkLogStore.setEnabled(false);
    networkLogStore.clear();
  }
}

/** Test-only. */
export function resetBootCapture() {
  booted = false;
}
