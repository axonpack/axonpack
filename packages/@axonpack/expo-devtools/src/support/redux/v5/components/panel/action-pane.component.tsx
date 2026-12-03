import { COPY_ATTRIBUTE } from '@axonpack/react-native-devtools-tab';
import { useState } from 'react';

import { StateDiff } from '../../../../../core/components/state-diff.component';
import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { JsonTree } from '../../../../../devtools-remote-tab/components/network-panel/request-detail/json-tree.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import { reduxStore } from '../../stores/redux.store';
import type { ReduxActionEntry } from '../../types/redux.type';
import { formatClockTime } from '../../utils/format-redux.util';

/**
 * The app's action sheet as a side pane: the action, what it changed, and the state after it, with
 * the sheet's buttons. Dispatch again goes through the store's own `dispatch`.
 */
export function ActionPane({ entry, onClose }: { entry: ReduxActionEntry; onClose: () => void }) {
  // Keyed by the entry it answers, so opening another row does not carry an old error over.
  const [error, setError] = useState<{ id: string; message: string } | null>(null);

  return (
    <PanelPane
      title={entry.type}
      onClose={onClose}
      actions={
        <>
          <button
            className="axonpack-nav-text-button"
            title="Dispatch this action again"
            onClick={() => {
              const message = reduxStore.dispatch(entry.action, entry.store);
              setError(message === null ? null : { id: entry.id, message });
            }}>
            Dispatch again
          </button>
          <button
            className="axonpack-nav-text-button"
            title="Add this type to the types that are not recorded"
            onClick={() => {
              reduxStore.denyType(entry.type);
              onClose();
            }}>
            Stop recording this type
          </button>
          <button
            className="axonpack-net-button"
            data-icon="copy"
            title="Copy action as JSON"
            {...{ [COPY_ATTRIBUTE]: JSON.stringify(entry.action, null, 2) }}
          />
        </>
      }>
      {error?.id === entry.id && <p className="axonpack-nav-error">{error.message}</p>}
      <details open className="axonpack-net-section">
        <summary>Action at {formatClockTime(entry.timestamp)}</summary>
        <JsonTree value={entry.action as unknown as JsonValue} />
      </details>
      <details open className="axonpack-net-section">
        <summary>Changes</summary>
        <StateDiff before={entry.prevState} after={entry.state} />
      </details>
      <details className="axonpack-net-section">
        <summary>State after</summary>
        <JsonTree value={(entry.state ?? null) as JsonValue} defaultExpanded={false} />
      </details>
    </PanelPane>
  );
}
