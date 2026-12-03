import { SyncedInput } from './network-panel/synced-input.component';
import type { SearchModes } from '../../core/utils/text-search.util';

const MODES: { key: keyof SearchModes; icon: string; title: string }[] = [
  { key: 'matchCase', icon: 'match-case', title: 'Match case' },
  { key: 'wholeWord', icon: 'match-whole-word', title: 'Match whole word' },
  { key: 'regex', icon: 'regular-expression', title: 'Use regular expression' },
];

/**
 * The filter box of a panel's filter bar: the text, a clear button and the three search modes. The
 * value lives in the view store the app's tab reads too, so typing on one side filters both.
 */
export function PanelSearchField({
  search,
  modes,
  invalid,
  placeholder,
  onChange,
}: {
  search: string;
  modes: SearchModes;
  invalid: boolean;
  placeholder: string;
  onChange: (patch: { search?: string; modes?: SearchModes }) => void;
}) {
  return (
    <span className="axonpack-net-filter" data-icon="filter" data-invalid={invalid || undefined}>
      <SyncedInput
        value={search}
        onChange={(next) => onChange({ search: next })}
        placeholder={placeholder}
      />
      {search.length > 0 && (
        <button
          className="axonpack-net-button"
          data-icon="cross-circle-filled"
          title="Clear"
          onClick={() => onChange({ search: '' })}
        />
      )}
      {MODES.map((mode) => (
        <button
          key={mode.key}
          className="axonpack-net-button"
          data-icon={mode.icon}
          aria-pressed={modes[mode.key]}
          title={mode.title}
          onClick={() => onChange({ modes: { ...modes, [mode.key]: !modes[mode.key] } })}
        />
      ))}
    </span>
  );
}
