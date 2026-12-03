import type { PreviewListLabels, PreviewStatusInfo } from '@axonpack/preview';

/**
 * Preview's header card as one line: what runs now, where from, and its facts as chips, then the
 * card's buttons. Show details opens the card's details in the pane.
 */
export function PreviewStatusStrip({
  status,
  labels,
  detailsOpen,
  onDetails,
}: {
  status: PreviewStatusInfo;
  labels: PreviewListLabels;
  detailsOpen: boolean;
  onDetails: () => void;
}) {
  const { app } = status;
  const version = app.version
    ? `${app.version}${app.buildNumber ? ` (${app.buildNumber})` : ''}`
    : null;
  const where = status.address === status.title ? null : status.address;
  const chips: { text: string; tone?: string; title: string }[] = [
    { text: status.label, title: labels.running },
    ...(status.online === false
      ? [{ text: labels.offline, tone: 'error', title: labels.offline }]
      : []),
    ...(status.isDefault
      ? [{ text: labels.defaultServerChip, title: labels.defaultServerChip }]
      : []),
    ...(status.environment ? [{ text: status.environment, title: labels.environment }] : []),
    ...(status.branch ? [{ text: status.branch, title: labels.branch }] : []),
    ...(version ? [{ text: version, title: labels.version }] : []),
  ];

  return (
    <div className="axonpack-pv-strip" role="toolbar" aria-label={labels.running}>
      <span className="axonpack-pv-now" title={[status.title, where].filter(Boolean).join('\n')}>
        <span className="axonpack-pv-now-title">{status.title}</span>
        {where && <span className="axonpack-pv-now-where">{where}</span>}
      </span>
      <span className="axonpack-pv-chips">
        {chips.map((chip) => (
          <span
            key={`${chip.title}:${chip.text}`}
            className="axonpack-pv-chip"
            data-tone={chip.tone}
            title={chip.title}>
            {chip.text}
          </span>
        ))}
      </span>
      <span className="axonpack-net-spacer" />
      {status.scanning && <span className="axonpack-pv-busy">{labels.scanning}</span>}
      <button className="axonpack-nav-text-button" aria-pressed={detailsOpen} onClick={onDetails}>
        {labels.showDetails}
      </button>
      {status.canGoBack && (
        <button className="axonpack-nav-text-button" onClick={() => status.backToDefault()}>
          {labels.backToDefault}
        </button>
      )}
      <button
        className="axonpack-nav-text-button"
        disabled={status.loading}
        onClick={() => status.refresh().catch(() => undefined)}>
        {status.loading ? labels.scanning : labels.refresh}
      </button>
    </div>
  );
}
