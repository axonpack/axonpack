/// <reference path="../react-reconciler.d.ts" />
import { version } from "react";
import createReconciler192 from "react-reconciler";
import createReconciler193 from "react-reconciler-19-3";

/**
 * Which reconciler build matches the app's React.
 *
 * A reconciler is built against one React release and reads that release's internals. 0.33 on
 * React 19.3 throws inside `startTransition` (it reads a field 19.3 no longer sets), which showed up
 * as a failed tab on every Fast Refresh. So both are installed and the app's own React picks one.
 * Their API is the same for everything this package calls.
 */
export function usesReconciler193(reactVersion: string): boolean {
  const [major = 0, minor = 0] = reactVersion.split(".").map(Number);
  return major > 19 || (major === 19 && minor >= 3);
}

export const createReconciler = usesReconciler193(version)
  ? createReconciler193
  : createReconciler192;
