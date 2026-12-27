// jest only lets a mock factory read variables whose names start with "mock".
const mockState: { native: Record<string, unknown> | null } = { native: null };

jest.mock("expo", () => ({
  requireOptionalNativeModule: () => mockState.native,
}));

const load = (native: Record<string, unknown> | null) => {
  mockState.native = native;
  let mod!: typeof import("./index");
  jest.isolateModules(() => {
    mod = require("./index");
  });
  return mod;
};

test("without the native module every reader says unavailable", async () => {
  const insights = load(null);
  expect(insights.isAvailable).toBe(false);
  expect(insights.readStatus()).toBeNull();
  expect(await insights.readUsage()).toBeNull();
  expect(insights.hasUsageAccess()).toBe(false);
  expect(() => insights.openUsageAccessSettings()).not.toThrow();
});

test("with the native module the readers pass its answers through", async () => {
  const status = {
    battery: 0.5,
    charging: true,
    volume: { media: 1, ring: 2, alarm: 3, notification: 4 },
    ringer: "normal",
    network: "wifi",
  };
  const usage = { todayMs: 1, weekMs: 2, byHour: [], apps: [] };
  const openUsageAccessSettings = jest.fn();
  const insights = load({
    readStatus: () => status,
    readUsage: async () => usage,
    hasUsageAccess: () => true,
    openUsageAccessSettings,
  });
  expect(insights.isAvailable).toBe(true);
  expect(insights.readStatus()).toBe(status);
  expect(await insights.readUsage()).toBe(usage);
  expect(insights.hasUsageAccess()).toBe(true);
  insights.openUsageAccessSettings();
  expect(openUsageAccessSettings).toHaveBeenCalled();
});
