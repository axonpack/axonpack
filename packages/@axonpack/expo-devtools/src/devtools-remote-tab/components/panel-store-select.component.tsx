/** `<select>` has no null, so "All stores" is the empty value. */
const ALL = '';
const HEAVY = 'Showing every store at once is heavier and can be slow with many or large stores.';

/**
 * Which state store a support's panel shows: each by name in the order they were registered, then
 * "All stores" last with a warning sign (an `<option>` holds text only), since drawing every store
 * at once is heavier and can be slow with many or large stores. `null` is all of them. Hidden with fewer than two stores, where there is nothing to pick.
 */
export function PanelStoreSelect({
  names,
  picked,
  onChange,
}: {
  names: string[];
  picked: string | null;
  onChange: (name: string | null) => void;
}) {
  if (names.length < 2) return null;
  return (
    <span className="axonpack-net-select" title={picked === null ? HEAVY : 'Store'}>
      <select
        aria-label="Store"
        value={picked ?? ALL}
        onChange={(event) => onChange(event.target.value === ALL ? null : event.target.value)}>
        {names.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
        <option value={ALL} title={HEAVY}>
          ⚠ All stores
        </option>
      </select>
    </span>
  );
}
