import type { ActionTypeMatcher } from '../utils/action-type-lists.util';

/** What a Redux action has to be for the tab to show it: a plain object with a string `type`. */
export type ReduxAction = { type: string; [key: string]: unknown };

/**
 * One row in the Redux tab: an action the store reduced. Read them with
 * `devtools.reduxStore.getSnapshot()`; the store keeps the most recent 200, newest first.
 */
export type ReduxActionEntry = {
  /** Unique id for this row, stable for as long as it is in the buffer. */
  id: string;
  /** When the reducer finished with it, as `Date.now()` milliseconds. */
  timestamp: number;
  /** The name of the store that reduced it. */
  store: string;
  type: string;
  /** The whole action as dispatched, `type` included. */
  action: ReduxAction;
  /** The state before the action. Redux never mutates it, so holding the reference is enough. */
  prevState: unknown;
  /** The state after the action. */
  state: unknown;
};

/** The part of a Redux store the tab calls. Structural, so the package needs no redux types. */
export type ReduxStoreLike = {
  getState(): unknown;
  dispatch(action: ReduxAction): unknown;
};

/** What `devtoolsReduxEnhancer()` takes. */
export type ReduxEnhancerOptions = {
  /**
   * The store's name in the tab, for an app with more than one store. A second store of the same
   * name replaces the first. Left out, the store is `store`, then `store 2`, and so on.
   */
  name?: string;
};

/** What `useSupport()` returns. */
export type ReduxSupportData = {
  /** The attached stores' names. */
  stores: string[];
  /** The recorded actions, newest first, the last 200. */
  actions: ReduxActionEntry[];
  /** The picked store's state now, read live. `undefined` until a store uses the enhancer. */
  state: unknown;
  paused: boolean;
};

/** What `configure()` takes: which action types the Redux tab keeps, and whether it starts recording. */
export type ReduxSupportConfig = {
  /**
   * Open the Redux tab with recording paused, so no action is kept until the record button in its
   * toolbar is pressed. Defaults to `false`. While paused the panels stop refreshing.
   */
  disabledByDefault?: boolean;
  /**
   * Record only these action types. A string matches one type exactly, a RegExp is tested against
   * it. Empty or left out, every type is recorded.
   *
   * ```ts
   * allow: [/^cart\//, 'auth/signedIn']
   * ```
   */
  allow?: ActionTypeMatcher[];
  /**
   * Never record these action types, for the action an app fires dozens of times a second. Wins
   * over `allow`. More can be added from the panel while the app runs.
   *
   * ```ts
   * deny: ['timer/tick', /^analytics\//]
   * ```
   */
  deny?: ActionTypeMatcher[];
};
