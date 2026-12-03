import { DEFAULT_LABELS } from "../../../constants/preview-list/theme.const";
import type { DevServerHost } from "../../dev-preview-servers/hosts.util";
import { hostToAdd } from "../host-to-add.util";

const HOSTS: DevServerHost[] = [
  { host: "localhost", port: 19150, source: "built-in" },
  { host: "qa-mac.local", port: 19150, source: "user" },
];

test("a host to add, or why not in the list's words", () => {
  expect(hostToAdd("192.168.1.24", HOSTS, DEFAULT_LABELS)).toEqual({
    host: { host: "192.168.1.24", port: 19150 },
  });
  expect(hostToAdd("not a host!", HOSTS, DEFAULT_LABELS)).toEqual({
    error: DEFAULT_LABELS.hostInvalid,
  });
  expect(hostToAdd("qa-mac.local", HOSTS, DEFAULT_LABELS)).toEqual({
    error: "qa-mac.local is already in the list.",
  });
  expect(hostToAdd("localhost", HOSTS, DEFAULT_LABELS)).toEqual({
    error: "localhost is always checked.",
  });
});
