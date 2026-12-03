import type { ReactNode } from 'react';

import { zustandViewStore } from '../../stores/zustand-view.store';
import { useZustandStore, zustandStore } from '../../stores/zustand.store';

/** Record, clear | filter | stores, set … the count, in the Network panel's order. */
export function ZustandPanelToolbar({
  filtersOpen,
  filtered,
  shown,
  total,
  onStores,
  onSet,
  storeSelect,
}: {
  filtersOpen: boolean;
  filtered: boolean;
  shown: number;
  total: number;
  onStores: () => void;
  onSet: () => void;
  /** The store dropdown, shown with two or more stores. */
  storeSelect?: ReactNode;
}) {
  const recording = !useZustandStore(zustandStore.isPaused);

  return (
    <div className="axonpack-net-bar" role="toolbar" aria-label="Zustand">
      <button
        className="axonpack-net-button"
        data-icon={recording ? 'record-stop' : 'record-start'}
        data-red={recording || undefined}
        aria-pressed={recording}
        title={recording ? 'Stop recording changes' : 'Record changes'}
        onClick={() => zustandStore.setPaused(recording)}
      />
      <button
        className="axonpack-net-button"
        data-icon="clear"
        title="Clear changes"
        onClick={zustandStore.clear}
      />
      <span className="axonpack-net-divider" />
      <button
        className="axonpack-net-button"
        data-icon={filtered ? 'filter-filled' : 'filter'}
        aria-pressed={filtersOpen}
        title="Filter"
        onClick={() => zustandViewStore.setFiltersOpen(!filtersOpen)}
      />
      <span className="axonpack-net-divider" />
      {storeSelect}
      <button
        className="axonpack-nav-text-button"
        title="Each store's state now"
        onClick={onStores}>
        Stores
      </button>
      <button className="axonpack-nav-text-button" title="Set a value" onClick={onSet}>
        Set
      </button>
      <span className="axonpack-net-spacer" />
      <span className="axonpack-nav-count">{shown === total ? total : `${shown} / ${total}`}</span>
    </div>
  );
}
