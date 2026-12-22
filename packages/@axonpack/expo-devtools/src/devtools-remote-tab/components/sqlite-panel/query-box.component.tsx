import { sqliteStore } from '../../../features/sqlite/stores/sqlite.store';

/** Cmd or Ctrl with Enter runs the query, as in a SQL client. */
export function QueryBox({ query }: { query: string }) {
  return (
    <div className="axonpack-sqlite-query">
      <textarea
        aria-label="SQL"
        placeholder="SELECT * FROM ..."
        spellCheck={false}
        value={query}
        onChange={(event) => sqliteStore.setQuery(String(event.target.value))}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) sqliteStore.runQuery();
        }}
      />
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
