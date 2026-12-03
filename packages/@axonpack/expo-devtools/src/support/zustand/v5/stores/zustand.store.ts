import { EventEmitter } from 'expo';

import { createStoreHook } from '../../../../core/stores/axon.store';
import { coalesceNotify } from '../../../../core/utils/coalesce-notify.util';
import { setAtPath } from '../utils/set-state-path.util';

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

type Registration = {
  store: ZustandStoreLike;
  redact?: (state: unknown) => unknown;
  unsubscribe?: () => void;
  /** The last raw state and what `redact` made of it, so an unchanged state keeps one reference. */
  raw?: unknown;
  shown?: unknown;
};

type ZustandEvents = { change: () => void };

const MAX_ENTRIES = 200;
const DROPPED = Symbol('dropped');

const registrations = new Map<string, Registration>();
let names: string[] = [];
let entries: ZustandChangeEntry[] = [];
let active = false;
let paused = false;
let sequence = 0;

const emitter = new EventEmitter<ZustandEvents>();
const notify = coalesceNotify(emitter);

function shown(reg: Registration, raw: unknown): unknown {
  if (reg.raw === raw && 'shown' in reg) return reg.shown;
  let next: unknown;
  try {
    next = reg.redact ? reg.redact(raw) : raw;
  } catch {
    next = DROPPED;
  }
  reg.raw = raw;
  reg.shown = next;
  return next;
}

function listen(name: string, reg: Registration) {
  reg.unsubscribe = reg.store.subscribe((state, prevState) => {
    const before = shown(reg, prevState);
    const after = shown(reg, state);
    if (!paused && before !== DROPPED && after !== DROPPED) {
      sequence += 1;
      const entry = { id: `zustand-${sequence}`, timestamp: Date.now(), store: name };
      entries = [{ ...entry, prevState: before, state: after }, ...entries].slice(0, MAX_ENTRIES);
    }
    // Notified while paused too: the current state is a live reading, not a row.
    notify();
  });
}

export const zustandStore = {
  getSnapshot(): ZustandChangeEntry[] {
    return entries;
  },
  /** The registered names, in the order they were registered. */
  getStoreNames(): string[] {
    return names;
  },
  /** One store's state now, after `redact`. Undefined when `redact` threw. */
  getState(name: string): unknown {
    const reg = registrations.get(name);
    if (!reg) return undefined;
    const state = shown(reg, reg.store.getState());
    return state === DROPPED ? undefined : state;
  },
  /** Whether the stores are being watched: the support is in `supports` and the devtools started. */
  isActive(): boolean {
    return active;
  },
  isPaused(): boolean {
    return paused;
  },
  subscribe(listener: () => void) {
    const subscription = emitter.addListener('change', listener);
    return () => subscription.remove();
  },
  setPaused(nextPaused: boolean) {
    paused = nextPaused;
    notify();
  },
  /**
   * Adds a store under its name, replacing one already there, so a store Fast Refresh made again
   * takes the old one's place. Until `activate()` this only keeps the reference: nothing subscribes
   * and nothing is recorded. Returns a function that takes this store off again.
   */
  register(store: ZustandStoreLike, { name, redact }: ZustandStoreOptions): () => void {
    registrations.get(name)?.unsubscribe?.();
    const reg: Registration = { store, redact };
    registrations.set(name, reg);
    names = [...registrations.keys()];
    if (active) listen(name, reg);
    notify();
    return () => {
      if (registrations.get(name) !== reg) return;
      reg.unsubscribe?.();
      registrations.delete(name);
      names = [...registrations.keys()];
      notify();
    };
  },
  /** Called once the devtools have started with the support in `supports`. */
  activate() {
    if (active) return;
    active = true;
    registrations.forEach((reg, name) => listen(name, reg));
    notify();
  },
  /**
   * Sets the value at `path` in one store through its own `setState`, so the change lands in the
   * list like any other. Only the objects along the path are copied; actions and every other branch
   * keep their reference. Returns an error message, or `null` when it went through.
   */
  setValue(name: string, path: readonly string[], value: unknown): string | null {
    const reg = registrations.get(name);
    if (!reg) return `No store is registered as "${name}".`;
    if (path.length === 0) return 'Name the key to set.';
    try {
      reg.store.setState(setAtPath(reg.store.getState(), path, value), true);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  },
  clear() {
    entries = [];
    notify();
  },
  /** Test-only. */
  reset() {
    registrations.forEach((reg) => reg.unsubscribe?.());
    registrations.clear();
    names = [];
    entries = [];
    active = false;
    paused = false;
    notify();
  },
};

export const useZustandStore = createStoreHook(zustandStore.subscribe);

/** What `useSupport()` returns. */
export type ZustandSupportData = {
  /** The registered store names. */
  stores: string[];
  /** The recorded changes, newest first, the last 200. */
  changes: ZustandChangeEntry[];
  paused: boolean;
};

/** The hook every support entry exports under this name. It reads the store the tab and topic read. */
export function useSupport(): ZustandSupportData {
  return {
    stores: useZustandStore(zustandStore.getStoreNames),
    changes: useZustandStore(zustandStore.getSnapshot),
    paused: useZustandStore(zustandStore.isPaused),
  };
}
