/** Structural, because each store types its emitter with its own event map. */
type ChangeEmitter = {
  listenerCount(eventName: 'change'): number;
  emit(eventName: 'change'): void;
};

/** How often a store tells the views to look: at most once per 300 ms, about 3 updates a second. */
export const UI_NOTIFY_INTERVAL_MS = 300;

/** Every store waiting for the next flush, in the order it asked. A Set, so twice is once. */
const pending = new Set<ChangeEmitter>();
let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * One timer for every store: the stores that changed in a window all emit in one synchronous loop,
 * so React batches them into one render pass instead of one per store.
 */
function flush() {
  timer = undefined;
  const emitters = [...pending];
  pending.clear();
  emitters.forEach((emitter) => emitter.emit('change'));
}

/**
 * Turns a stream of store changes into at most one notification per `UI_NOTIFY_INTERVAL_MS`, and
 * none at all while nothing is listening. The call comes at the end of the window, so the last one
 * always sees the newest state. All stores share the window (see `flush`).
 *
 * A log store is written to once per line, and a chatty app writes far more lines than a list can
 * usefully redraw: without this, a burst of a hundred logs is a hundred renders of every view
 * subscribed to the store. The entries are in the buffer the moment they are added either way; this
 * only decides how often anything is told to look, which is all `useSyncExternalStore` needs.
 *
 * The listener check is the bigger half in a real app: with the panel closed, nothing subscribes,
 * and recording then costs an array write and nothing else.
 */
export function coalesceNotify(emitter: ChangeEmitter): () => void {
  return () => {
    if (emitter.listenerCount('change') === 0) return;
    pending.add(emitter);
    timer ??= setTimeout(flush, UI_NOTIFY_INTERVAL_MS);
  };
}

/** Emits at once, for clear, pause, reset and picking, and drops the store's pending flush. */
export function emitNow(emitter: ChangeEmitter) {
  pending.delete(emitter);
  emitter.emit('change');
}
