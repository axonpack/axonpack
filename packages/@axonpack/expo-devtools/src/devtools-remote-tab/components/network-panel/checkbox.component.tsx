export function Checkbox({
  label,
  title,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  title?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="axonpack-net-checkbox" title={title} data-disabled={disabled || undefined}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        aria-description={title}
        onChange={() => onChange(!checked)}
      />
      {label}
    </label>
  );
}
