// No renderer here, so React runs the hook as a plain function with the effect called at once.
const mockCalls: string[] = [];

jest.mock("react", () => ({
  useState: (init: () => unknown) => [init(), () => {}],
  useEffect: (effect: () => void) => effect(),
}));
jest.mock("react-native", () => ({
  AppState: { addEventListener: () => ({ remove() {} }) },
}));
jest.mock("expo", () => ({
  requireOptionalNativeModule: () => ({
    readStatus: () => mockCalls.push("read"),
    addListener: () => {
      mockCalls.push("subscribe");
      return { remove() {} };
    },
  }),
}));

test("useDeviceStatus reads again after subscribing, so no change is missed", () => {
  const { useDeviceStatus } = require("./use-device-status");
  useDeviceStatus();
  expect(mockCalls).toEqual(["read", "subscribe", "read"]);
});
