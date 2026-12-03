/**
 * The part of a Zustand store the tab calls: the store API `withDevtools` is handed, the hook
 * `create()` returns, or a vanilla `createStore()` store. Structural, so the package needs no
 * zustand types, and Zustand 4 and 5 both fit.
 */
export type ZustandStoreLike = {
  getState(): unknown;
  setState(state: unknown, replace?: boolean): void;
  subscribe(listener: (state: unknown, prevState: unknown) => void): () => void;
};

/** What `withDevtools` and `attachStore` take. */
export type ZustandStoreOptions = {
  /** The store's id in the tab. A second store of the same name replaces the first. */
  name: string;
  /**
   * Runs on every state before the tab, the CLI or the prompt sees it. Return a copy with the
   * secrets changed. If it throws, the change is not recorded.
   */
  redact?: (state: unknown) => unknown;
};

/**
 * One row in the Zustand tab: a change to one store, newest first, the last 200. Both states are
 * after `redact`.
 */
export type ZustandChangeEntry = {
  id: string;
  /** When the store changed, as `Date.now()` milliseconds. */
  timestamp: number;
  /** The store's `name`. */
  store: string;
  prevState: unknown;
  state: unknown;
};

/** What `useSupport()` returns. */
export type ZustandSupportData = {
  /** The registered store names. */
  stores: string[];
  /** The recorded changes, newest first, the last 200. */
  changes: ZustandChangeEntry[];
  paused: boolean;
};

/** What `configure()` takes. */
export type ZustandSupportConfig = {
  /**
   * Open the Zustand tab with recording paused, so no change is kept until the record button in
   * its toolbar is pressed. Defaults to `false`. The current state is still shown while paused.
   */
  disabledByDefault?: boolean;
};
