import type { PreviewItem } from '@axonpack/preview';

/** A preview row's main button (Download, Resume, Update or Switch), or its Delete. */
export type PreviewRowAction = 'main' | 'delete';

export type PreviewQuestion = 'other-build' | 'unpublished';

/**
 * Which question preview's own list asks before a row's button, if any: before getting or running
 * a preview made for another build, and before deleting a download the bucket no longer lists,
 * since it can't come back. `bucketAnswered` is false until the bucket has listed once, and until
 * then nothing is known to be unpublished.
 */
export function previewActionConfirm(
  item: Pick<PreviewItem, 'otherBuild' | 'local' | 'listed'>,
  action: PreviewRowAction,
  bucketAnswered: boolean
): PreviewQuestion | null {
  if (action === 'delete') {
    return item.local && !item.listed && bucketAnswered ? 'unpublished' : null;
  }
  return item.otherBuild ? 'other-build' : null;
}
