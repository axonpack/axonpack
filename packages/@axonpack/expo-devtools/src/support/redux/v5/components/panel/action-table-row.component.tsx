import { memo } from 'react';

import { findMatches, type Matcher } from '../../../../../core/utils/text-search.util';
import { HighlightedText } from '../../../../../devtools-remote-tab/components/console-panel/highlighted-text.component';
import type { ReduxActionEntry } from '../../types/redux.type';
import { formatActionPreview, formatClockTime } from '../../utils/format-redux.util';

function ActionTableRowBase({
  entry,
  showStore,
  matcher,
  selected,
  onSelect,
}: {
  entry: ReduxActionEntry;
  showStore: boolean;
  matcher: Matcher | null;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const preview = formatActionPreview(entry.action) ?? '';
  return (
    <div
      className="axonpack-net-row"
      data-selected={selected || undefined}
      onClick={() => onSelect(entry.id)}>
      <span>{formatClockTime(entry.timestamp)}</span>
      {showStore && (
        <span title={entry.store}>
          <HighlightedText text={entry.store} ranges={findMatches(entry.store, matcher)} />
        </span>
      )}
      <span title={entry.type}>
        <HighlightedText text={entry.type} ranges={findMatches(entry.type, matcher)} />
      </span>
      <span className="axonpack-nav-params" title={preview}>
        <HighlightedText text={preview} ranges={findMatches(preview, matcher)} />
      </span>
    </div>
  );
}

/** An entry is never replaced once stored, so this skips every row but a new one. */
export const ActionTableRow = memo(ActionTableRowBase);
