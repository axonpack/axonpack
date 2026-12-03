import type { PreviewAgentRow } from '../constants/preview-agent.const';

export type PreviewRowActions = {
  switch: boolean;
  download: boolean;
  update: boolean;
  delete: boolean;
};

const NONE: PreviewRowActions = { switch: false, download: false, update: false, delete: false };

/**
 * The buttons preview's own list gives a row. The `preview` topic refuses every other action, and
 * the DevTools panel draws only these, so the two can't drift apart.
 */
export function previewRowActions(row: PreviewAgentRow): PreviewRowActions {
  if (row.kind === 'now') return NONE;
  if (row.kind === 'server') return { ...NONE, switch: !row.active };
  const downloading = row.status === 'downloading';
  return {
    switch: !row.active && !downloading,
    // A paused download carries on from the files it already has, as the list's Resume does.
    download: row.status === 'available' || row.status === 'paused',
    update: row.status === 'update-available',
    // A paused one has only its stopped download on the device, which Delete clears too.
    delete: (!!row.data.local || row.status === 'paused') && !downloading,
  };
}
