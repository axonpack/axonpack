import type { PreviewItem } from '@axonpack/preview';
import { useState } from 'react';

import { PreviewErrorBar } from './preview-error-bar.component';
import { PreviewRowPane } from './preview-row-pane.component';
import { PreviewServersView } from './preview-servers-view.component';
import { PreviewStatusStrip } from './preview-status-strip.component';
import { PreviewsTable } from './previews-table.component';
import { NAVIGATION_PANEL_CSS } from '../../../../../devtools-remote-tab/components/navigation-panel/navigation-panel-css.const';
import { SyncedInput } from '../../../../../devtools-remote-tab/components/network-panel/synced-input.component';
import { PanelSplit } from '../../../../../devtools-remote-tab/components/panel-split.component';
import { NETWORK_PANEL_CSS } from '../../../../../devtools-remote-tab/constants/network-panel-css.const';
import { PREVIEW_PANEL_CSS } from '../../constants/preview-panel-css.const';
import { runPreviewRowAction } from '../../services/run-preview-row-action.service';
import {
  previewActionConfirm,
  type PreviewRowAction,
} from '../../utils/preview-action-confirm.util';

type PreviewModule = typeof import('@axonpack/preview');
export type PreviewAsk = { key: string; action: PreviewRowAction };

// Asked once a session, as preview's own list does.
let otherBuildConfirmed = false;

/**
 * The Preview tab in React Native DevTools, laid out like the other panels: what runs now in one
 * strip, the previews or the dev servers as a table, and a row's details and buttons in a side
 * pane. Everything comes from preview's own hooks and functions, the ones its list uses, so the two
 * show the same rows, hints and buttons. It looks for dev servers while open, as the list does.
 */
export function PreviewPanel({ preview }: { preview: PreviewModule }) {
  const labels = preview.DEFAULT_LABELS;
  const api = preview.usePreview();
  const status = preview.usePreviewStatus(labels);
  const data = preview.usePreviewListData(labels);
  const [view, setView] = useState<'previews' | 'servers'>('previews');
  const [selected, setSelected] = useState<string | null>(null);
  const [ask, setAsk] = useState<PreviewAsk | null>(null);
  const [search, setSearch] = useState('');

  const serversShown = data.items.some((item) => item.type === 'dev-servers-header');
  const shownView = serversShown ? view : 'previews';
  const row = data.items.find((item) => item.key === selected);
  const servers = data.items.filter((item) => item.type === 'dev-server').length;
  const previews = data.items.filter((item) => item.type === 'preview').length;
  const searchable = data.items.some(
    (item) => item.type === 'preview' || item.type === 'incompatible'
  );

  const run = (key: string, item: PreviewItem, action: PreviewRowAction) => {
    const question = previewActionConfirm(item, action, api.remote !== null);
    if (question === 'unpublished' || (question === 'other-build' && !otherBuildConfirmed)) {
      setSelected(key);
      setAsk({ key, action });
      return;
    }
    setAsk(null);
    runPreviewRowAction(preview, api, item, action);
  };
  const answer = (item: PreviewItem) => {
    if (!ask) return;
    if (previewActionConfirm(item, ask.action, true) === 'other-build') otherBuildConfirmed = true;
    setAsk(null);
    runPreviewRowAction(preview, api, item, ask.action);
  };
  const select = (key: string) => {
    setSelected(key);
    if (ask?.key !== key) setAsk(null);
  };
  const paneOpen = selected === 'now' || row !== undefined;

  return (
    <div className={`axonpack-net axonpack-nav axonpack-pv${paneOpen ? ' axonpack-pv-paned' : ''}`}>
      <style>{NETWORK_PANEL_CSS}</style>
      <style>{NAVIGATION_PANEL_CSS}</style>
      <style>{PREVIEW_PANEL_CSS}</style>
      <PreviewStatusStrip
        status={status}
        labels={labels}
        detailsOpen={selected === 'now'}
        onDetails={() => select('now')}
      />
      {data.failure && (
        <PreviewErrorBar
          failure={data.failure}
          labels={labels}
          onRetry={api.refresh}
          onDismiss={preview.previewsStore.clearError}
        />
      )}
      <div className="axonpack-net-bar axonpack-pv-views">
        {serversShown &&
          (['previews', 'servers'] as const).map((each) => (
            <button
              key={each}
              className="axonpack-net-type"
              aria-pressed={shownView === each}
              onClick={() => setView(each)}>
              {each === 'previews' ? labels.previewsTitle : labels.devPreviewServersTitle}
              <span className="axonpack-pv-count">{each === 'previews' ? previews : servers}</span>
            </button>
          ))}
        {shownView === 'previews' && searchable && (
          <span className="axonpack-net-filter" data-icon="filter">
            <SyncedInput
              value={search}
              onChange={setSearch}
              placeholder="Filter by title, id or branch"
            />
          </span>
        )}
      </div>
      <PanelSplit
        list={
          shownView === 'servers' ? (
            <PreviewServersView
              items={data.items}
              labels={labels}
              running={status.running}
              alive={data.alive}
              defaultServer={data.defaultServer}
              selectedKey={selected}
              preview={preview}
              onSelect={select}
            />
          ) : (
            <PreviewsTable
              items={data.items}
              labels={labels}
              search={search}
              selectedKey={selected}
              preview={preview}
              onSelect={select}
              onAction={run}
              onDeleteAll={api.removeIncompatible}
              loading={api.loading}
            />
          )
        }
        pane={
          paneOpen && (
            <PreviewRowPane
              key={selected}
              item={selected === 'now' ? null : (row ?? null)}
              status={status}
              labels={labels}
              preview={preview}
              ask={ask?.key === selected ? ask.action : null}
              onAction={run}
              onAnswer={answer}
              onCancel={() => setAsk(null)}
              onClose={() => setSelected(null)}
            />
          )
        }
      />
    </div>
  );
}
