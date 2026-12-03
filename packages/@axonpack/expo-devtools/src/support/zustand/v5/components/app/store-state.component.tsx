import { useCallback } from 'react';

import { JsonTree } from '../../../../../core/components/json-tree';
import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { useZustandStore, zustandStore } from '../../stores/zustand.store';

/** One store's live state. Its own component so each store reads its own snapshot. */
export function StoreState({ name }: { name: string }) {
  const state = useZustandStore(useCallback(() => zustandStore.getState(name), [name]));
  return <JsonTree value={(state ?? null) as JsonValue} rootLabel={name} defaultExpanded={false} />;
}
