import {
  type DevServerHost,
  type HostAddress,
  checkNewHost,
  formatHost,
  parseHost,
} from "../dev-preview-servers/hosts.util";
import type { PreviewListLabels } from "../../components/preview-list/preview-list.types";

/**
 * `text` as a host to add beside `hosts`, or why it can't be added, in the list's words: Add a host
 * shows this under its field.
 */
export function hostToAdd(
  text: string,
  hosts: readonly DevServerHost[],
  labels: Pick<
    PreviewListLabels,
    "hostInvalid" | "hostDuplicate" | "hostBuiltIn"
  >,
): { host: HostAddress } | { error: string } {
  const host = checkNewHost(text, hosts);
  if (typeof host !== "string") return { host };
  const typed = parseHost(text);
  return {
    error:
      host === "invalid" || !typed
        ? labels.hostInvalid
        : (host === "duplicate"
            ? labels.hostDuplicate
            : labels.hostBuiltIn
          ).replace("{host}", formatHost(typed)),
  };
}
