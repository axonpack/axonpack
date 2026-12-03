import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { JsonTree } from '../../../../../devtools-remote-tab/components/network-panel/request-detail/json-tree.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import { reduxStore, useReduxStore } from '../../stores/redux.store';

/** The store's state now, read live, so it follows every action, recorded or not. */
export function StatePane({ onClose }: { onClose: () => void }) {
  const state = useReduxStore(reduxStore.getCurrentState);
  return (
    <PanelPane title="Current state" onClose={onClose}>
      {state === undefined ? (
        <p className="axonpack-net-none">No store uses the enhancer yet.</p>
      ) : (
        <JsonTree value={state as JsonValue} defaultExpanded={false} />
      )}
    </PanelPane>
  );
}
