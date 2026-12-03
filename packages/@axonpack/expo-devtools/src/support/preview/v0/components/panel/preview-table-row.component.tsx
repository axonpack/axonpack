import type { PreviewItem, PreviewListLabels, PreviewStatus } from '@axonpack/preview';

import type { PreviewRowAction } from '../../utils/preview-action-confirm.util';

type PreviewModule = typeof import('@axonpack/preview');

const TONE: Partial<Record<PreviewStatus, string>> = {
  downloaded: 'success',
  downloading: 'pending',
  paused: 'pending',
  'update-available': 'pending',
  broken: 'error',
  crashed: 'error',
};

/**
 * One preview: its status as a dot and the list's short name, a bar while it downloads or is
 * paused, and the list's main button for it. Delete and the rest are in the pane.
 */
export function PreviewTableRow({
  item,
  labels,
  preview,
  selected,
  onSelect,
  onAction,
}: {
  item: PreviewItem;
  labels: PreviewListLabels;
  preview: PreviewModule;
  selected: boolean;
  onSelect: () => void;
  onAction: (action: PreviewRowAction) => void;
}) {
  const { entry, status } = item;
  const main = preview.previewRowMain(item);
  const percent = item.progress === null ? null : Math.round(item.progress * 100);
  const time = entry.publishedAt
    ? new Date(entry.publishedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
    : '';

  return (
    <div
      className={`axonpack-net-row${item.allowed ? '' : ' axonpack-pv-dim'}`}
      data-selected={selected || undefined}
      onClick={onSelect}>
      <span title={entry.title}>{entry.title}</span>
      <span data-col="id" title={item.id}>
        {item.id}
      </span>
      <span data-col="env">{entry.environment ?? '-'}</span>
      <span data-col="branch" title={entry.branch ?? undefined}>
        {entry.branch ?? '-'}
      </span>
      <span className="axonpack-pv-status" title={labels.status[status]}>
        <i className="axonpack-pv-dot" data-tone={item.active ? 'success' : TONE[status]} />
        {/* Running means downloaded, as in the list: saying both is noise. */}
        {item.active && <span className="axonpack-pv-mark">{labels.active}</span>}
        {item.active && status === 'downloaded' ? null : labels.statusShort[status]}
        {percent !== null && (
          <span className="axonpack-pv-progress" aria-label={`${percent}%`}>
            <i style={{ width: `${percent}%` }} />
          </span>
        )}
      </span>
      <span data-col="time" title={time}>
        {time}
      </span>
      <span className="axonpack-pv-act">
        {main && (
          // The click reaches the row too, since a tab can't stop it in time, so the row opens.
          <button className="axonpack-nav-text-button" onClick={() => onAction('main')}>
            {labels[main === 'switch' ? 'switchTo' : main]}
          </button>
        )}
      </span>
    </div>
  );
}
