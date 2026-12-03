import type { ReactNode } from 'react';

import { reduxViewStore } from '../../stores/redux-view.store';
import { reduxStore, useReduxStore } from '../../stores/redux.store';

/** Record, clear | filter | current state, dispatch … the count, in the Network panel's order. */
export function ReduxPanelToolbar({
  filtersOpen,
  filtered,
  shown,
  total,
  onState,
  onDispatch,
  storeSelect,
}: {
  filtersOpen: boolean;
  filtered: boolean;
  shown: number;
  total: number;
  onState: () => void;
  onDispatch: () => void;
  /** The store dropdown, shown with two or more stores. */
  storeSelect?: ReactNode;
}) {
  const recording = !useReduxStore(reduxStore.isPaused);

  return (
    <div className="axonpack-net-bar" role="toolbar" aria-label="Redux">
      <button
        className="axonpack-net-button"
        data-icon={recording ? 'record-stop' : 'record-start'}
        data-red={recording || undefined}
        aria-pressed={recording}
        title={recording ? 'Stop recording actions' : 'Record actions'}
        onClick={() => reduxStore.setPaused(recording)}
      />
      <button
        className="axonpack-net-button"
        data-icon="clear"
        title="Clear actions"
        onClick={reduxStore.clear}
      />
      <span className="axonpack-net-divider" />
      <button
        className="axonpack-net-button"
        data-icon={filtered ? 'filter-filled' : 'filter'}
        aria-pressed={filtersOpen}
        title="Filter"
        onClick={() => reduxViewStore.setFiltersOpen(!filtersOpen)}
      />
      <span className="axonpack-net-divider" />
      {storeSelect}
      <button
        className="axonpack-nav-text-button"
        title="The picked store's state now"
        onClick={onState}>
        Current state
      </button>
      <button className="axonpack-nav-text-button" title="Dispatch an action" onClick={onDispatch}>
        Dispatch
      </button>
      <span className="axonpack-net-spacer" />
      <span className="axonpack-nav-count">{shown === total ? total : `${shown} / ${total}`}</span>
    </div>
  );
}
