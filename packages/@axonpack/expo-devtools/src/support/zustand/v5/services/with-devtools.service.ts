import { zustandStore } from '../stores/zustand.store';
import type { ZustandStoreLike, ZustandStoreOptions } from '../types/zustand.type';

/**
 * Shows a Zustand store in the Zustand tab. Wrap the store's initializer:
 *
 * ```ts
 * const useCart = create(withDevtools((set) => ({ items: [] }), { name: 'cart' }));
 * const useCart = create<Cart>()(withDevtools((set) => ({ items: [] }), { name: 'cart' }));
 * const cartStore = createStore(withDevtools((set) => ({ items: [] }), { name: 'cart' }));
 * ```
 *
 * It hands the initializer's state back as it is and changes nothing about the store. It only keeps
 * the store under `name`, and the tab subscribes once the devtools have started with the Zustand
 * support in `supports`. A store made again under the same name, as Fast Refresh does, replaces the
 * old one.
 */
export function withDevtools<TInitializer extends (...args: any[]) => unknown>(
  initializer: TInitializer,
  options: ZustandStoreOptions
): TInitializer {
  return ((set: unknown, get: unknown, api: ZustandStoreLike, ...rest: unknown[]) => {
    const state = initializer(set, get, api, ...rest);
    zustandStore.register(api, options);
    return state;
  }) as TInitializer;
}

/**
 * Shows a store you can't wrap, such as one a library creates, in the Zustand tab. Replaces a store
 * already shown under the same name. Returns a function that takes it off the tab again.
 */
export function attachStore(store: ZustandStoreLike, options: ZustandStoreOptions): () => void {
  return zustandStore.register(store, options);
}
