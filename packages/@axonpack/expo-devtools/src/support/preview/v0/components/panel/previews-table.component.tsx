import type { PreviewItem, PreviewListItem, PreviewListLabels } from '@axonpack/preview';

import { PreviewTableRow } from './preview-table-row.component';
import { matchesPreviewSearch } from '../../utils/preview-search.util';
import type { PreviewRowAction } from '../../utils/preview-action-confirm.util';

type PreviewModule = typeof import('@axonpack/preview');

const published = (iso: string | undefined) =>
  iso ? new Date(iso).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '';

/**
 * The previews in preview's list order: this build's, other builds' under their headers, then
 * downloads made for another native build. The list's own empty and not set up rows are a quiet
 * message here, in its words.
 */
export function PreviewsTable({
  items,
  labels,
  search,
  selectedKey,
  preview,
  onSelect,
  onAction,
  onDeleteAll,
  loading,
}: {
  items: PreviewListItem[];
  labels: PreviewListLabels;
  search: string;
  selectedKey: string | null;
  preview: PreviewModule;
  onSelect: (key: string) => void;
  onAction: (key: string, item: PreviewItem, action: PreviewRowAction) => void;
  onDeleteAll: () => unknown;
  /** The bucket is being asked. The list shows no row for it, only its Refresh turning. */
  loading: boolean;
}) {
  const start = items.findIndex((item) => item.type === 'previews-header');
  const shown = items
    .slice(start)
    .filter(
      (item) =>
        (item.type !== 'preview' || matchesPreviewSearch(item.item, search)) &&
        (item.type !== 'incompatible' || matchesPreviewSearch(item.preview, search))
    );
  const rows = shown.filter((item) => item.type === 'preview' || item.type === 'incompatible');
  const searchable = items.some((item) => item.type === 'preview' || item.type === 'incompatible');

  return (
    <>
      <div className="axonpack-net-grid axonpack-pv-previews">
        {rows.length > 0 && (
          <div className="axonpack-net-row axonpack-net-head">
            <span>Title</span>
            <span data-col="id">Id</span>
            <span data-col="env">{labels.environment}</span>
            <span data-col="branch">{labels.branch}</span>
            <span>Status</span>
            <span data-col="time">{labels.published}</span>
            <span />
          </div>
        )}
        {shown.map((item) => {
          switch (item.type) {
            case 'previews-header':
              return item.thisBuild ? (
                <div key={item.key} className="axonpack-pv-group">
                  <strong>{labels.thisBuildTitle}</strong>
                </div>
              ) : null;
            case 'not-configured':
              return (
                <p key={item.key} className="axonpack-pv-quiet">
                  <strong>{labels.previewsNotConfigured}</strong>
                  {labels.previewsNotConfiguredHint}
                </p>
              );
            case 'hint':
              return (
                <p key={item.key} className="axonpack-pv-quiet">
                  {labels[item.hint]}
                </p>
              );
            case 'section-header':
              return (
                <div key={item.key} className="axonpack-pv-group">
                  <strong>
                    {item.section === 'other' ? labels.otherBuildsTitle : labels.olderBuildsTitle}
                  </strong>
                  <span>
                    {item.section === 'other' ? labels.otherBuildsHint : labels.olderBuildsHint}
                  </span>
                </div>
              );
            case 'preview':
              return (
                <PreviewTableRow
                  key={item.key}
                  item={item.item}
                  labels={labels}
                  preview={preview}
                  selected={item.key === selectedKey}
                  onSelect={() => onSelect(item.key)}
                  onAction={(action) => onAction(item.key, item.item, action)}
                />
              );
            case 'incompatible-header':
              return (
                <div key={item.key} className="axonpack-pv-group">
                  <strong>{labels.incompatibleTitle}</strong>
                  <span>{labels.incompatibleHint}</span>
                  <span className="axonpack-net-spacer" />
                  <button className="axonpack-nav-text-button" onClick={() => onDeleteAll()}>
                    {labels.deleteAll}
                  </button>
                </div>
              );
            case 'incompatible':
              return (
                <div
                  key={item.key}
                  className="axonpack-net-row axonpack-pv-dim"
                  data-selected={item.key === selectedKey || undefined}
                  onClick={() => onSelect(item.key)}>
                  <span title={item.preview.entry.title}>{item.preview.entry.title}</span>
                  <span data-col="id">{item.preview.id}</span>
                  <span data-col="env">{item.preview.entry.environment ?? '-'}</span>
                  <span data-col="branch">{item.preview.entry.branch ?? '-'}</span>
                  <span>{labels.incompatibleTitle}</span>
                  <span data-col="time">{published(item.preview.entry.publishedAt)}</span>
                  <span />
                </div>
              );
            default:
              return null;
          }
        })}
        {loading && !searchable && shown.length === 1 && (
          <p className="axonpack-pv-quiet">{labels.refresh}…</p>
        )}
        {searchable && rows.length === 0 && (
          <p className="axonpack-pv-quiet">No previews match your filter</p>
        )}
      </div>
    </>
  );
}
