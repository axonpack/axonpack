import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { JsonTree } from '../../../../../devtools-remote-tab/components/network-panel/request-detail/json-tree.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import { reduxStore, useReduxStore } from '../../stores/redux.store';

/**
 * The picked store's state now, read live, so it follows every action, recorded or not. With "All
 * stores", one section per store.
 */
export function StatePane({ onClose }: { onClose: () => void }) {
  const state = useReduxStore(reduxStore.getCurrentState);
  const names = useReduxStore(reduxStore.getStoreNames);
  const picked = useReduxStore(reduxStore.getPickedStore);
  // Subscribed for its changes: with "All stores" the states are read live below.
  useReduxStore(reduxStore.getSnapshot);
  return (
    <PanelPane title="Current state" onClose={onClose}>
      {state === undefined ? (
        <p className="axonpack-net-none">No store uses the enhancer yet.</p>
      ) : picked === null && names.length > 1 ? (
        names.map((name) => (
          <details key={name} className="axonpack-net-section">
            <summary>{name}</summary>
            <JsonTree
              value={(reduxStore.getState(name) ?? null) as JsonValue}
              defaultExpanded={false}
            />
          </details>
        ))
      ) : (
        <JsonTree value={state as JsonValue} defaultExpanded={false} />
      )}
    </PanelPane>
  );
}
