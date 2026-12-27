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
  expect(insights.readMediaTodayMs()).toBeNull();
  expect(insights.getPermissions()).toEqual({
    usageAccess: false,
    notificationAccess: false,
  });
  expect(insights.isSharing()).toBe(false);
  expect(insights.isServiceRunning()).toBe(false);
  expect(insights.drainNotifications()).toEqual([]);
  expect(() => insights.startSharing("a", "b")).not.toThrow();
  expect(() => insights.stopSharing()).not.toThrow();
  expect(() => insights.onNotification(() => {}).remove()).not.toThrow();
  expect(() => insights.onTick(() => {}).remove()).not.toThrow();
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
  const sub = { remove: jest.fn() };
  const addListener = jest.fn(() => sub);
  const startSharing = jest.fn();
  const insights = load({
    readStatus: () => status,
    readUsage: async () => usage,
    readMediaTodayMs: () => 42,
    getPermissions: () => ({ usageAccess: true, notificationAccess: false }),
    isSharing: () => true,
    isServiceRunning: () => true,
    startSharing,
    drainNotifications: () => [{ app: "a" }],
    addListener,
  });
  expect(insights.isAvailable).toBe(true);
  expect(insights.readStatus()).toBe(status);
  expect(await insights.readUsage()).toBe(usage);
  expect(insights.readMediaTodayMs()).toBe(42);
  expect(insights.getPermissions().usageAccess).toBe(true);
  expect(insights.isSharing()).toBe(true);
  expect(insights.isServiceRunning()).toBe(true);
  insights.startSharing("t", "x");
  expect(startSharing).toHaveBeenCalledWith("t", "x");
  expect(insights.drainNotifications()).toHaveLength(1);
  expect(insights.onNotification(() => {})).toBe(sub);
  expect(addListener).toHaveBeenCalledWith(
    "onNotification",
    expect.any(Function),
  );
  insights.onTick(() => {});
  expect(addListener).toHaveBeenCalledWith("onTick", expect.any(Function));
});
