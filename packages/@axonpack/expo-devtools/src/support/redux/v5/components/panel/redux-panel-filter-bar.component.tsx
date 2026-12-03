import type { SearchModes } from '../../../../../core/utils/text-search.util';
import { PanelSearchField } from '../../../../../devtools-remote-tab/components/panel-search-field.component';
import { reduxViewStore } from '../../stores/redux-view.store';
import { reduxStore, useReduxStore } from '../../stores/redux.store';
import { formatActionTypeMatcher } from '../../utils/action-type-lists.util';

/**
 * The search, then the types the config only records and the ones it skips. A skipped type is
 * taken off the list with its button, as the app's chip does.
 */
export function ReduxPanelFilterBar({
  filters,
  invalid,
}: {
  filters: { search: string; modes: SearchModes };
  invalid: boolean;
}) {
  const allow = useReduxStore(reduxStore.getAllowList);
  const deny = useReduxStore(reduxStore.getDenyList);

  return (
    <div className="axonpack-net-bar axonpack-nav-filters" role="toolbar" aria-label="Filter">
      <PanelSearchField
        search={filters.search}
        modes={filters.modes}
        invalid={invalid}
        placeholder="Filter actions"
        onChange={reduxViewStore.patchFilters}
      />
      {allow.length > 0 && (
        <>
          <span className="axonpack-net-divider" />
          <span className="axonpack-nav-label">
            Only recording {allow.map(formatActionTypeMatcher).join(', ')}
          </span>
        </>
      )}
      <span className="axonpack-net-divider" />
      <div className="axonpack-net-types" role="group" aria-label="Not recorded">
        <span className="axonpack-nav-label">Not recorded</span>
        {deny.length === 0 ? (
          <span className="axonpack-nav-label">none</span>
        ) : (
          deny.map((matcher) => (
            <button
              key={formatActionTypeMatcher(matcher)}
              className="axonpack-net-type"
              title="Record this type again"
              onClick={() => reduxStore.removeDenied(matcher)}>
              {formatActionTypeMatcher(matcher)} ✕
            </button>
          ))
        )}
      </div>
    </div>
  );
}
