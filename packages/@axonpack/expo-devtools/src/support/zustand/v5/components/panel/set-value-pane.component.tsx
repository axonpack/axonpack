import { useState } from 'react';

import { SyncedInput } from '../../../../../devtools-remote-tab/components/network-panel/synced-input.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import { useZustandStore, zustandStore } from '../../stores/zustand.store';
import { parseStatePath, parseTypedValue } from '../../utils/set-state-path.util';

/** Set one value in a store, typed as JSON. It goes through the store's own `setState`. */
export function SetValuePane({ onClose }: { onClose: () => void }) {
  const names = useZustandStore(zustandStore.getStoreNames);
  const [picked, setPicked] = useState<string | null>(null);
  const [pathText, setPathText] = useState('');
  const [valueText, setValueText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const store = picked ?? zustandStore.getPickedStore() ?? names[0];
  const path = parseStatePath(pathText);
  const parsed = parseTypedValue(valueText);
  const ready = store !== undefined && path.length > 0 && parsed.ok;

  function submit() {
    if (!ready) return;
    const message = zustandStore.setValue(store, path, parsed.value);
    if (message === null) onClose();
    else setError(message);
  }

  return (
    <PanelPane title="Set a value" onClose={onClose}>
      <div className="axonpack-net-editor">
        {names.length > 1 && (
          <div className="axonpack-nav-choices" role="group" aria-label="Store">
            <span className="axonpack-nav-label">Store</span>
            {names.map((name) => (
              <button
                key={name}
                className="axonpack-net-type"
                aria-pressed={name === store}
                onClick={() => setPicked(name)}>
                {name}
              </button>
            ))}
          </div>
        )}
        <label className="axonpack-net-field">
          Key
          <SyncedInput
            value={pathText}
            onChange={(next) => {
              setPathText(next);
              setError(null);
            }}
            placeholder="todos[0].done"
            label="Key"
          />
        </label>
        <span className="axonpack-nav-label">Value (JSON)</span>
        <SyncedInput
          value={valueText}
          onChange={(next) => {
            setValueText(next);
            setError(null);
          }}
          placeholder="true"
          label="Value"
          multiline
        />
        <div className="axonpack-net-editor-actions">
          <button
            className="axonpack-net-action"
            data-tone="accent"
            disabled={!ready}
            onClick={submit}>
            Set
          </button>
        </div>
        {(error ?? parsed.error) && <p className="axonpack-nav-error">{error ?? parsed.error}</p>}
      </div>
    </PanelPane>
  );
}
