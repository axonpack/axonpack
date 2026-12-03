import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { JsonTree } from '../../../../../devtools-remote-tab/components/network-panel/request-detail/json-tree.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import { useZustandStore, zustandStore } from '../../stores/zustand.store';

/**
 * Every store shown with `withDevtools` or `attachStore`, each with its state now. It re-renders
 * on every change while recording, as the app's tab does.
 */
export function StoresPane({ onClose }: { onClose: () => void }) {
  const allNames = useZustandStore(zustandStore.getStoreNames);
  const picked = useZustandStore(zustandStore.getPickedStore);
  // The picked store only, or every store with "All stores".
  const names = picked === null ? allNames : [picked];
  // Subscribed for its changes: a state is read live below, and this is what re-renders on one.
  useZustandStore(zustandStore.getSnapshot);

  return (
    <PanelPane title="Stores" onClose={onClose}>
      {names.length === 0 && (
        <p className="axonpack-net-none">No store uses withDevtools() or attachStore() yet.</p>
      )}
      {names.map((name) => (
        <details key={name} open={names.length === 1} className="axonpack-net-section">
          <summary>{name}</summary>
          <JsonTree
            value={(zustandStore.getState(name) ?? null) as JsonValue}
            defaultExpanded={false}
          />
        </details>
      ))}
    </PanelPane>
  );
}
