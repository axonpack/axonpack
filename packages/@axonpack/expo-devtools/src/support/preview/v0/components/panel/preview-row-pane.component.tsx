import type {
  PreviewItem,
  PreviewListItem,
  PreviewListLabels,
  PreviewStatusInfo,
} from '@axonpack/preview';

import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { JsonTree } from '../../../../../devtools-remote-tab/components/network-panel/request-detail/json-tree.component';
import { PanelPane } from '../../../../../devtools-remote-tab/components/panel-pane.component';
import {
  previewActionConfirm,
  type PreviewRowAction,
} from '../../utils/preview-action-confirm.util';

type PreviewModule = typeof import('@axonpack/preview');
type Line = [string, string | null | undefined];

const when = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString() : null);
const build = (version?: string | null, number?: string | null) =>
  version ? `${version}${number ? ` (${number})` : ''}` : null;

/**
 * A row's details in the side pane: what runs now (the header card's Show details), a preview with
 * its buttons, a dev server, or another build's download. Preview's questions are asked here, not in
 * a native alert, which would open on the device. Below the facts is everything preview knows.
 */
export function PreviewRowPane({
  item,
  status,
  labels,
  preview,
  ask,
  onAction,
  onAnswer,
  onCancel,
  onClose,
}: {
  /** Null for what runs now. */
  item: PreviewListItem | null;
  status: PreviewStatusInfo;
  labels: PreviewListLabels;
  preview: PreviewModule;
  ask: PreviewRowAction | null;
  onAction: (key: string, item: PreviewItem, action: PreviewRowAction) => void;
  onAnswer: (item: PreviewItem) => void;
  onCancel: () => void;
  onClose: () => void;
}) {
  let title = status.title;
  let lines: Line[] = [];
  let data: unknown;
  let actions = null;
  let question = null;
  let note: string | null = null;

  if (item === null) {
    const { backToDefault, refresh, ...rest } = status;
    data = rest;
    lines = [
      [labels.running, status.label],
      [labels.author, status.author],
      [labels.published, when(status.publishedAt)],
      [labels.branch, status.branch],
      [labels.previewId, status.id],
      [labels.environment, status.environment],
      [labels.app, status.app.name],
      [labels.version, build(status.app.version, status.app.buildNumber)],
      [labels.commit, status.commit?.slice(0, 7)],
      [
        labels.platform,
        status.app.platform === 'ios'
          ? 'iOS'
          : status.app.platform === 'android'
            ? 'Android'
            : null,
      ],
    ];
  } else if (item.type === 'preview') {
    const row = item.item;
    const { entry } = row;
    title = entry.title;
    data = row;
    lines = [
      ['Status', labels.status[row.status]],
      [labels.previewId, row.id],
      [labels.branch, entry.branch],
      [labels.environment, entry.environment],
      [labels.author, entry.author],
      [labels.published, when(entry.publishedAt)],
      [labels.builtFor, row.otherBuild ? build(entry.appVersion, entry.buildNumber) : null],
    ];
    note =
      row.status === 'broken'
        ? labels.brokenHint
        : row.status === 'crashed'
          ? `${labels.crashedHint} ${row.crash ?? ''}`.trim()
          : null;
    const main = preview.previewRowMain(row);
    actions = (
      <>
        {main && (
          <button
            className="axonpack-nav-text-button"
            onClick={() => onAction(item.key, row, 'main')}>
            {labels[main === 'switch' ? 'switchTo' : main]}
          </button>
        )}
        {preview.previewRowCanDelete(row) && (
          <button
            className="axonpack-nav-text-button"
            onClick={() => onAction(item.key, row, 'delete')}>
            {labels.delete}
          </button>
        )}
      </>
    );
    const asked = ask && previewActionConfirm(row, ask, true);
    if (asked) {
      const unpublished = asked === 'unpublished';
      question = (
        <div className="axonpack-pv-question" role="alertdialog">
          <strong>
            {unpublished ? labels.deleteUnpublishedTitle : labels.otherBuildConfirmTitle}
          </strong>
          <p>{unpublished ? labels.deleteUnpublishedMessage : labels.otherBuildConfirmMessage}</p>
          <button className="axonpack-nav-text-button" onClick={() => onAnswer(row)}>
            {unpublished ? labels.delete : labels.otherBuildConfirm}
          </button>
          <button className="axonpack-nav-text-button" onClick={onCancel}>
            {labels.cancel}
          </button>
        </div>
      );
    }
  } else if (item.type === 'dev-server') {
    const { server } = item;
    title = server.announced ? server.title : server.hostPort;
    data = server;
    lines = [
      ['Address', server.hostPort],
      [labels.branch, server.branch],
      [labels.version, server.version],
      ['Worktree', server.worktree],
      [
        'This build',
        server.compatible === null
          ? labels.localUnknownBuild
          : server.compatible
            ? 'Compatible'
            : labels.localIncompatible,
      ],
    ];
  } else if (item.type === 'incompatible') {
    const { entry } = item.preview;
    title = entry.title;
    data = item.preview;
    lines = [
      [labels.previewId, item.preview.id],
      [labels.branch, entry.branch],
      [labels.environment, entry.environment],
      [labels.published, when(entry.publishedAt)],
      [labels.builtFor, build(entry.appVersion, entry.buildNumber)],
    ];
    note = labels.incompatibleHint;
  }

  return (
    <PanelPane title={title} onClose={onClose} actions={actions}>
      {question}
      {note && <p className="axonpack-pv-hint">{note}</p>}
      <div className="axonpack-net-kv" style={{ paddingTop: 8 }}>
        {lines
          .filter(([, value]) => value)
          .map(([name, value]) => (
            <div key={name}>
              <span>{name}</span>
              <span>{value}</span>
            </div>
          ))}
      </div>
      <JsonTree value={data as JsonValue} defaultExpanded={false} />
    </PanelPane>
  );
}
