import { useCallback, useMemo, useState } from 'react';

import { ActionPane } from './action-pane.component';
import { ActionTable } from './action-table.component';
import { DispatchPane } from './dispatch-pane.component';
import { ReduxPanelFilterBar } from './redux-panel-filter-bar.component';
import { ReduxPanelToolbar } from './redux-panel-toolbar.component';
import { StatePane } from './state-pane.component';
import { buildMatcher } from '../../../../../core/utils/text-search.util';
import { NAVIGATION_PANEL_CSS } from '../../../../../devtools-remote-tab/components/navigation-panel/navigation-panel-css.const';
import { PanelSplit } from '../../../../../devtools-remote-tab/components/panel-split.component';
import { PanelStoreSelect } from '../../../../../devtools-remote-tab/components/panel-store-select.component';
import { NETWORK_PANEL_CSS } from '../../../../../devtools-remote-tab/constants/network-panel-css.const';
import { useReduxViewStore } from '../../stores/redux-view.store';
import { reduxStore, useReduxStore } from '../../stores/redux.store';
import { visibleActions } from '../../utils/format-redux.util';

/** The id, not the entry: an action can be cleared or pushed out of the 200. */
type Pane = { kind: 'action'; id: string } | { kind: 'state' } | { kind: 'dispatch' } | null;

/**
 * The Redux tab in React Native DevTools, over the same stores as the app's tab, so the list, the
 * search and the record button move together on both sides. Which pane is open is this surface's own.
 */
export function ReduxPanel() {
  const allEntries = useReduxStore(reduxStore.getSnapshot);
  const names = useReduxStore(reduxStore.getStoreNames);
  const picked = useReduxStore(reduxStore.getPickedStore);
  // The picked store's actions, or every store's with "All stores".
  const entries = useMemo(
    () => (picked === null ? allEntries : visibleActions(allEntries, null, picked)),
    [allEntries, picked]
  );
  const view = useReduxViewStore();
  const { filters } = view;
  const [pane, setPane] = useState<Pane>(null);
  const select = useCallback((id: string) => setPane({ kind: 'action', id }), []);
  const close = () => setPane(null);

  const matcher = useMemo(
    () => buildMatcher({ text: filters.search, ...filters.modes }),
    [filters.search, filters.modes]
  );
  const visible = useMemo(() => visibleActions(entries, matcher), [entries, matcher]);
  const selected =
    pane?.kind === 'action' ? entries.find((entry) => entry.id === pane.id) : undefined;

  return (
    <div className="axonpack-net axonpack-nav">
      <style>{NETWORK_PANEL_CSS}</style>
      <style>{NAVIGATION_PANEL_CSS}</style>
      <ReduxPanelToolbar
        filtersOpen={view.filtersOpen}
        filtered={filters.search.length > 0}
        shown={visible.length}
        total={entries.length}
        onState={() => setPane({ kind: 'state' })}
        onDispatch={() => setPane({ kind: 'dispatch' })}
        storeSelect=<PanelStoreSelect
          names={names}
          picked={picked}
          onChange={reduxStore.pickStore}
        />
      />
      {view.filtersOpen && (
        <ReduxPanelFilterBar filters={filters} invalid={matcher?.invalid ?? false} />
      )}
      <PanelSplit
        list=<ActionTable
          visible={visible}
          showStore={picked === null && names.length > 1}
          total={entries.length}
          matcher={matcher}
          selectedId={selected ? selected.id : null}
          onSelect={select}
        />
        pane={
          selected ? (
            <ActionPane entry={selected} onClose={close} />
          ) : pane?.kind === 'state' ? (
            <StatePane onClose={close} />
          ) : pane?.kind === 'dispatch' ? (
            <DispatchPane onClose={close} />
          ) : null
        }
      />
    </div>
  );
}
