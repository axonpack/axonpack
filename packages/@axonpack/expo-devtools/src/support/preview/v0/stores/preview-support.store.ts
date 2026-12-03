import { createAxonStore } from '../../../../core/stores/axon.store';
import type { PreviewSupportData } from '../types/preview-support.type';

export const previewSupportStore = createAxonStore<PreviewSupportData, object>(
  { status: null, previews: [], servers: [] },
  () => ({})
);

/**
 * The hook every support entry exports under this name. It reads the support's store, which the
 * `preview` CLI topic and the `>` prompt's `preview` read too.
 */
export const useSupport = previewSupportStore.useStore;
