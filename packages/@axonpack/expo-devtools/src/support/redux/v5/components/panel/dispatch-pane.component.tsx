import { useState } from 'react';

import { SyncedInput } from '../../../../../devtools-remote-tab/components/network-panel/synced-input.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import { reduxStore } from '../../stores/redux.store';
import { parseTypedAction } from '../../utils/format-redux.util';

/** Type an action as JSON and dispatch it through the store's own `dispatch`. */
export function DispatchPane({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const parsed = parseTypedAction(text);

  function submit() {
    if (!parsed.action) return;
    const message = reduxStore.dispatch(parsed.action);
    if (message === null) onClose();
    else setError(message);
  }

  return (
    <PanelPane title="Dispatch an action" onClose={onClose}>
      <div className="axonpack-net-editor">
        <span className="axonpack-nav-label">Action (JSON)</span>
        <SyncedInput
          value={text}
          onChange={(next) => {
            setText(next);
            setError(null);
          }}
          placeholder='{ "type": "cart/clear" }'
          label="Action"
          multiline
        />
        <div className="axonpack-net-editor-actions">
          <button
            className="axonpack-net-action"
            data-tone="accent"
            disabled={!parsed.action}
            onClick={submit}>
            Dispatch
          </button>
        </div>
        {(error ?? parsed.error) && <p className="axonpack-nav-error">{error ?? parsed.error}</p>}
      </div>
    </PanelPane>
  );
}
