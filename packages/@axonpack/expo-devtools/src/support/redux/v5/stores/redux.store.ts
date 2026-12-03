import { EventEmitter } from 'expo';

import { createStoreHook } from '../../../../core/stores/axon.store';
import { devtoolsReadyStore } from '../../../../core/stores/devtools-ready.store';
import { coalesceNotify, emitNow } from '../../../../core/utils/coalesce-notify.util';
import type {
  ReduxAction,
  ReduxActionEntry,
  ReduxStoreLike,
  ReduxSupportData,
} from '../types/redux.type';
import { isActionTypeRecorded, type ActionTypeMatcher } from '../utils/action-type-lists.util';

type ReduxEvents = {
  change: () => void;
};

const MAX_ENTRIES = 200;

let entries: ReduxActionEntry[] = [];
const attached = new Map<string, ReduxStoreLike>();
let names: string[] = [];
/** `null` is "All stores"; `undefined` is nothing picked yet, which shows the first store. */
let picked: string | null | undefined;
let paused = false;
let enabled = false;
let allow: readonly ActionTypeMatcher[] = [];
let deny: readonly ActionTypeMatcher[] = [];
let sequence = 0;

const emitter = new EventEmitter<ReduxEvents>();
const notify = coalesceNotify(emitter);
/** Clear and reset show at once, not at the end of the window. */
const notifyNow = () => emitNow(emitter);

/** The name a store asked for, or `store`, `store 2`, ... for one that did not ask. */
function nameFor(requested: string | undefined): string {
  if (requested) return requested;
  // ponytail: a store Fast Refresh makes again without a name becomes the next `store N`; name it
  // to have it replace the old one.
  let name = 'store';
  for (let n = 2; attached.has(name); n += 1) name = `store ${n}`;
  return name;
}

/** The store the tab shows, or `null` for all of them. A store that is gone falls back to the first. */
function pickedName(): string | null {
  if (picked === null) return null;
  return picked !== undefined && attached.has(picked) ? picked : (names[0] ?? null);
}

/** The store a single-store reading (state, dispatch) uses: the picked one, or the first. */
function targetName(): string | undefined {
  return pickedName() ?? names[0];
}

export const reduxStore = {
  getSnapshot(): ReduxActionEntry[] {
    return entries;
  },
  /** Whether the app added the enhancer. The tab is only there once it has. */
  isAttached(): boolean {
    return attached.size > 0;
  },
  /** The attached stores' names, in the order they were created. */
  getStoreNames(): string[] {
    return names;
  },
  /** The store the tab and the panel show: the one picked, the first by default, or `null` for all. */
  getPickedStore(): string | null {
    return pickedName();
  },
  pickStore(name: string | null) {
    picked = name;
    notifyNow();
  },
  /** One store's state, read live: Redux hands back the same object until something changes. */
  getState(name: string | undefined): unknown {
    return name === undefined ? undefined : attached.get(name)?.getState();
  },
  /** The picked store's state now, or the first store's with all of them picked. */
  getCurrentState(): unknown {
    const name = targetName();
    return name === undefined ? undefined : attached.get(name)?.getState();
  },
  getAllowList(): readonly ActionTypeMatcher[] {
    return allow;
  },
  getDenyList(): readonly ActionTypeMatcher[] {
    return deny;
  },
  isPaused(): boolean {
    return paused;
  },
  /**
   * Whether actions are recorded: the support is configured and the provider has started with
   * `enabled: true`. Until then the enhancer only passes actions on.
   */
  isEnabled(): boolean {
    return enabled && devtoolsReadyStore.isReady();
  },
  subscribe(listener: () => void) {
    const subscription = emitter.addListener('change', listener);
    return () => subscription.remove();
  },
  setEnabled(nextEnabled: boolean) {
    enabled = nextEnabled;
    notify();
  },
  setPaused(nextPaused: boolean) {
    paused = nextPaused;
    notifyNow();
  },
  /**
   * Called by the enhancer when the app creates its store, which is usually at import time and
   * before the provider has started, so it does not wait for `enabled`. Attaching costs nothing:
   * until the start, `record` returns straight away. A store with a name already taken replaces
   * the old one. Returns the name the store is kept under.
   */
  attach(store: ReduxStoreLike, requested?: string): string {
    const name = nameFor(requested);
    attached.set(name, store);
    names = [...attached.keys()];
    notify();
    return name;
  },
  setActionLists(next: {
    allow?: readonly ActionTypeMatcher[];
    deny?: readonly ActionTypeMatcher[];
  }) {
    if (next.allow) allow = next.allow;
    if (next.deny) deny = next.deny;
    notify();
  },
  /** Stop recording one type from the panel, for the action that fires dozens of times a second. */
  denyType(type: string) {
    if (deny.includes(type)) return;
    deny = [...deny, type];
    notify();
  },
  /** Undo `denyType`, or drop any other entry of the deny list. */
  removeDenied(matcher: ActionTypeMatcher) {
    deny = deny.filter((entry) => entry !== matcher);
    notify();
  },
  /**
   * The one way an action gets in. The current state follows every action, filtered out
   * or not: pausing and the lists stop the history, and the state is a live reading, not a row.
   */
  record(store: string, action: ReduxAction, prevState: unknown, state: unknown) {
    if (!reduxStore.isEnabled()) return;
    if (!paused && isActionTypeRecorded(action.type, allow, deny)) {
      sequence += 1;
      const entry = {
        id: `redux-${sequence}`,
        timestamp: Date.now(),
        store,
        type: action.type,
        action,
        prevState,
        state,
      };
      entries = [entry, ...entries].slice(0, MAX_ENTRIES);
    }
    // Paused, nothing is told: the panels show the state as it was when recording stopped.
    if (!paused) notify();
  },
  /**
   * Runs the action through the app's store, so it lands in the history like any other. Returns an
   * error message, or `null` when it went through. Middleware the app applied outside the enhancer
   * does not see it, because the enhancer only holds the store underneath that middleware. Goes to
   * the picked store (the first with all of them picked) unless another is named.
   */
  dispatch(action: ReduxAction, name = targetName()): string | null {
    const store = name === undefined ? undefined : attached.get(name);
    if (!store) return 'No Redux store is attached.';
    try {
      store.dispatch(action);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  },
  /** Empties the picked store's actions, or every store's with all of them picked. */
  clear() {
    const name = pickedName();
    entries = name === null ? [] : entries.filter((entry) => entry.store !== name);
    notifyNow();
  },
  /** Test-only; nothing detaches a store for the life of the process otherwise. */
  reset() {
    entries = [];
    attached.clear();
    names = [];
    picked = undefined;
    paused = false;
    enabled = false;
    allow = [];
    deny = [];
    notifyNow();
  },
};

export const useReduxStore = createStoreHook(reduxStore.subscribe);

/** The hook every support entry exports under this name. It reads the store the tab and topic read. */
export function useSupport(): ReduxSupportData {
  return {
    stores: useReduxStore(reduxStore.getStoreNames),
    actions: useReduxStore(reduxStore.getSnapshot),
    state: useReduxStore(reduxStore.getCurrentState),
    paused: useReduxStore(reduxStore.isPaused),
  };
}
