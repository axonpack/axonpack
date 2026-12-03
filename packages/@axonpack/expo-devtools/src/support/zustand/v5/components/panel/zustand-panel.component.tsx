import { useCallback, useMemo, useState } from 'react';

import { ChangePane } from './change-pane.component';
import { ChangeTable } from './change-table.component';
import { SetValuePane } from './set-value-pane.component';
import { StoresPane } from './stores-pane.component';
import { ZustandPanelToolbar } from './zustand-panel-toolbar.component';
import { buildMatcher } from '../../../../../core/utils/text-search.util';
import { NAVIGATION_PANEL_CSS } from '../../../../../devtools-remote-tab/components/navigation-panel/navigation-panel-css.const';
import { PanelSearchField } from '../../../../../devtools-remote-tab/components/panel-search-field.component';
import { PanelSplit } from '../../../../../devtools-remote-tab/components/panel-split.component';
import { PanelStoreSelect } from '../../../../../devtools-remote-tab/components/panel-store-select.component';
import { NETWORK_PANEL_CSS } from '../../../../../devtools-remote-tab/constants/network-panel-css.const';
import { useZustandViewStore, zustandViewStore } from '../../stores/zustand-view.store';
import { useZustandStore, zustandStore } from '../../stores/zustand.store';
import { visibleChanges } from '../../utils/format-zustand.util';

/** The id, not the entry: a change can be cleared or pushed out of the 200. */
type Pane = { kind: 'change'; id: string } | { kind: 'stores' } | { kind: 'set' } | null;

/**
 * The Zustand tab in React Native DevTools, over the same stores as the app's tab, so the changes,
 * the search and the record button move together on both sides. Which pane is open is this
 * surface's own.
 */
export function ZustandPanel() {
  const allEntries = useZustandStore(zustandStore.getSnapshot);
  const names = useZustandStore(zustandStore.getStoreNames);
  const picked = useZustandStore(zustandStore.getPickedStore);
  // The picked store's changes, or every store's with "All stores".
  const entries = useMemo(
    () => (picked === null ? allEntries : visibleChanges(allEntries, null, picked)),
    [allEntries, picked]
  );
  const view = useZustandViewStore();
  const { filters } = view;
  const [pane, setPane] = useState<Pane>(null);
  const select = useCallback((id: string) => setPane({ kind: 'change', id }), []);
  const close = () => setPane(null);

  const matcher = useMemo(
    () => buildMatcher({ text: filters.search, ...filters.modes }),
    [filters.search, filters.modes]
  );
  const visible = useMemo(() => visibleChanges(entries, matcher), [entries, matcher]);
  const selected =
    pane?.kind === 'change' ? entries.find((entry) => entry.id === pane.id) : undefined;

  return (
    <div className="axonpack-net axonpack-nav">
      <style>{NETWORK_PANEL_CSS}</style>
      <style>{NAVIGATION_PANEL_CSS}</style>
      <ZustandPanelToolbar
        filtersOpen={view.filtersOpen}
        filtered={filters.search.length > 0}
        shown={visible.length}
        total={entries.length}
        onStores={() => setPane({ kind: 'stores' })}
        onSet={() => setPane({ kind: 'set' })}
        storeSelect=<PanelStoreSelect
          names={names}
          picked={picked}
          onChange={zustandStore.pickStore}
        />
      />
      {view.filtersOpen && (
        <div className="axonpack-net-bar axonpack-nav-filters" role="toolbar" aria-label="Filter">
          <PanelSearchField
            search={filters.search}
            modes={filters.modes}
            invalid={matcher?.invalid ?? false}
            placeholder="Filter by store or key"
            onChange={zustandViewStore.patchFilters}
          />
        </div>
      )}
      <PanelSplit
        list=<ChangeTable
          visible={visible}
          total={entries.length}
          matcher={matcher}
          selectedId={selected ? selected.id : null}
          onSelect={select}
        />
        pane={
          selected ? (
            <ChangePane entry={selected} onClose={close} />
          ) : pane?.kind === 'stores' ? (
            <StoresPane onClose={close} />
          ) : pane?.kind === 'set' ? (
            <SetValuePane onClose={close} />
          ) : null
        }
      />
    </div>
  );
}
