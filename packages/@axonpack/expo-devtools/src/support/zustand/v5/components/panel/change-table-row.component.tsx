import { memo } from 'react';

import { findMatches, type Matcher } from '../../../../../core/utils/text-search.util';
import { HighlightedText } from '../../../../../devtools-remote-tab/components/console-panel/highlighted-text.component';
import type { ZustandChangeEntry } from '../../types/zustand.type';
import { formatChangedPaths, formatClockTime } from '../../utils/format-zustand.util';

function ChangeTableRowBase({
  entry,
  matcher,
  selected,
  onSelect,
}: {
  entry: ZustandChangeEntry;
  matcher: Matcher | null;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const changed = formatChangedPaths(entry);
  return (
    <div
      className="axonpack-net-row"
      data-selected={selected || undefined}
      onClick={() => onSelect(entry.id)}>
      <span>{formatClockTime(entry.timestamp)}</span>
      <span title={entry.store}>
        <HighlightedText text={entry.store} ranges={findMatches(entry.store, matcher)} />
      </span>
      <span className="axonpack-nav-params" title={changed}>
        <HighlightedText text={changed} ranges={findMatches(changed, matcher)} />
      </span>
    </div>
  );
}

/** An entry is never replaced once stored, so this skips every row but a new one. */
export const ChangeTableRow = memo(ChangeTableRowBase);
