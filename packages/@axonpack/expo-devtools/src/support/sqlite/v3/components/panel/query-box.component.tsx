import { sqliteStore } from '../../stores/sqlite.store';
import { SyncedInput } from '../../../../../devtools-remote-tab/components/network-panel/synced-input.component';

/**
 * The SQL box. No Cmd+Enter: a key event reaches the app without its modifiers, and plain Enter is
 * a new line, so Run is the button.
 */
export function QueryBox({ query }: { query: string }) {
  return (
    <div className="axonpack-sqlite-query">
      <SyncedInput
        value={query}
        onChange={sqliteStore.setQuery}
        placeholder="SELECT * FROM ..."
        label="SQL"
        multiline
      />
      {query.length > 0 && (
        <button
          className="axonpack-net-button"
          data-icon="cross"
          title="Clear"
          aria-label="Clear"
          onClick={() => sqliteStore.setQuery('')}
        />
      )}
      <button
        className="axonpack-net-action"
        data-tone="accent"
        title="Run query"
        onClick={() => sqliteStore.runQuery()}>
        Run
      </button>
    </div>
  );
}
