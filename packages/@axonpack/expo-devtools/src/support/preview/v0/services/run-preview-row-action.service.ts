import type { PreviewItem } from '@axonpack/preview';

import type { PreviewRowAction } from '../utils/preview-action-confirm.util';

type PreviewModule = typeof import('@axonpack/preview');

/** What `usePreview()` hands the list's buttons. */
export type PreviewRowApi = Pick<
  ReturnType<PreviewModule['usePreview']>,
  'download' | 'switchTo' | 'remove'
>;

/**
 * Runs a row's button with the function preview's own list calls for it. Another build's copy is
 * named by its key too. A failure lands in preview's `error`, which the panel's error bar shows.
 */
export function runPreviewRowAction(
  preview: Pick<PreviewModule, 'previewRowMain'>,
  api: PreviewRowApi,
  item: PreviewItem,
  action: PreviewRowAction
): void {
  const args: [string, string?] = item.otherBuild ? [item.id, item.key] : [item.id];
  if (action === 'delete') {
    api.remove(...args);
    return;
  }
  const main = preview.previewRowMain(item);
  if (main === 'switch') api.switchTo(...args);
  else if (main !== null) api.download(...args);
}
