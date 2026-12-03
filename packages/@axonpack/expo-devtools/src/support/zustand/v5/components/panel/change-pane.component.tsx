import { COPY_ATTRIBUTE } from '@axonpack/react-native-devtools-tab';

import { StateDiff } from '../../../../../core/components/state-diff.component';
import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { JsonTree } from '../../../../../devtools-remote-tab/components/network-panel/request-detail/json-tree.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import type { ZustandChangeEntry } from '../../types/zustand.type';
import { formatClockTime } from '../../utils/format-zustand.util';

function json(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2) ?? '';
  } catch {
    return String(value);
  }
}

/** The app's change sheet as a side pane: the diff against the state before, and the state after. */
export function ChangePane({ entry, onClose }: { entry: ZustandChangeEntry; onClose: () => void }) {
  return (
    <PanelPane
      title={`${entry.store} at ${formatClockTime(entry.timestamp)}`}
      onClose={onClose}
      actions=<button
        className="axonpack-net-button"
        data-icon="copy"
        title="Copy the state after as JSON"
        {...{ [COPY_ATTRIBUTE]: json(entry.state) }}
      />>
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
