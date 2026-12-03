import { expect, test } from "bun:test";

import { usesReconciler193 } from "../pick-reconciler.util";

test("React 19.2 keeps the 0.33 reconciler", () => {
  expect(usesReconciler193("19.2.0")).toBe(false);
  expect(usesReconciler193("19.2.3")).toBe(false);
});

test("React 19.3 and later use the 0.34 reconciler", () => {
  expect(usesReconciler193("19.3.0")).toBe(true);
  expect(usesReconciler193("19.3.0-canary-abc123")).toBe(true);
  expect(usesReconciler193("19.4.1")).toBe(true);
  expect(usesReconciler193("20.0.0")).toBe(true);
});
