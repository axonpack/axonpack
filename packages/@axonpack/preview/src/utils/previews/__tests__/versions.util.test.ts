import { compareBuilds } from "../versions.util";

const b = (appVersion: string, buildNumber = "") => ({
  appVersion,
  buildNumber,
});

test("orders by app version, by number, then by build number", () => {
  expect(compareBuilds(b("1.10.0"), b("1.9.0"))).toBeGreaterThan(0);
  expect(compareBuilds(b("1.2"), b("1.2.0"))).toBe(0);
  expect(compareBuilds(b("3.8.3", "120"), b("3.8.3", "99"))).toBeGreaterThan(0);
  expect(compareBuilds(b("2.0.0"), b("10.0.0"))).toBeLessThan(0);
  expect(compareBuilds(b("1.0.0-beta"), b("1.0.0-alpha"))).toBeGreaterThan(0);
});
