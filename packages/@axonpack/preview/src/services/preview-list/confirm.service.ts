import { Alert } from "react-native";

import type { PreviewListLabels } from "../../components/preview-list/preview-list.types";

// Asked once per run: QA who said yes to one build's preview has read the warning.
let otherBuildConfirmed = false;

/** Runs `action` once QA has said yes to the warning about previews made for another build. */
export function confirmOtherBuild(
  labels: PreviewListLabels,
  action: () => unknown,
): void {
  if (otherBuildConfirmed) {
    action();
    return;
  }
  Alert.alert(labels.otherBuildConfirmTitle, labels.otherBuildConfirmMessage, [
    { text: labels.cancel, style: "cancel" },
    {
      text: labels.otherBuildConfirm,
      onPress: () => {
        otherBuildConfirmed = true;
        action();
      },
    },
  ]);
}

/** Asks before deleting a download the bucket no longer lists, since it can't come back. */
export function confirmDeleteUnpublished(
  labels: PreviewListLabels,
  action: () => unknown,
): void {
  Alert.alert(labels.deleteUnpublishedTitle, labels.deleteUnpublishedMessage, [
    { text: labels.cancel, style: "cancel" },
    {
      text: labels.delete,
      style: "destructive",
      onPress: () => {
        action();
      },
    },
  ]);
}

/** For tests: the next one asks again. */
export function resetOtherBuildConfirm(): void {
  otherBuildConfirmed = false;
}
