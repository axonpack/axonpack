import { disk } from "./fake-file-system.test-helper";
import { readLocalPreview } from "../local-previews.service";
import { resetCrashWatch, watchOtherBuildCrash } from "../crash.service";

jest.mock("expo-file-system", () => require("./fake-file-system.test-helper"));

const mockNative = {
  key: "fingerprint-mine",
  select: jest.fn(),
  state: () => ({
    bundle: mockNative.bundle,
    broken: [] as string[],
    loaded: mockNative.bundle
      ? { kind: "preview" as const, id: mockNative.bundle.split("/")[0] }
      : { kind: "default" as const },
  }),
  bundle: null as string | null,
};
jest.mock("expo", () => ({ requireOptionalNativeModule: () => mockNative }));

const saveDownload = (folder: string, key: string) => {
  const root = "file:/docs/preview";
  disk.set(`${root}/${folder}/ios`, "dir");
  disk.set(
    `${root}/${folder}/ios.json`,
    new TextEncoder().encode(
      JSON.stringify({ id: "a", platform: "ios", key, entry: { id: "a" } }),
    ),
  );
};

const handlers: ((error: unknown, isFatal?: boolean) => void)[] = [];
const appHandler = jest.fn();
beforeEach(() => {
  disk.clear();
  handlers.length = 0;
  jest.clearAllMocks();
  resetCrashWatch();
  (globalThis as { ErrorUtils?: unknown }).ErrorUtils = {
    getGlobalHandler: () => appHandler,
    setGlobalHandler: (h: (typeof handlers)[number]) => handlers.push(h),
  };
});

const config = { enabled: true, buildKey: "fingerprint-mine" };

test("a fatal error in another build's preview marks it crashed and goes back to the default", async () => {
  saveDownload("a~fingerprint-dev", "fingerprint-dev");
  mockNative.bundle = "a~fingerprint-dev/ios/main.jsbundle";
  await watchOtherBuildCrash(config);
  const error = new Error("undefined is not a function");
  handlers[0](error, false);
  expect(mockNative.select).not.toHaveBeenCalled();
  handlers[0](error, true);
  expect(mockNative.select).toHaveBeenCalledWith(null, null);
  expect(
    (await readLocalPreview("a~fingerprint-dev", "ios"))?.crash?.message,
  ).toBe("undefined is not a function");
  // The app's own handler still runs, for both.
  expect(appHandler).toHaveBeenCalledTimes(2);
});

test("this build's own preview is left to the app's handler", async () => {
  saveDownload("a", "fingerprint-mine");
  mockNative.bundle = "a/ios/main.jsbundle";
  await watchOtherBuildCrash(config);
  expect(handlers).toEqual([]);
});
