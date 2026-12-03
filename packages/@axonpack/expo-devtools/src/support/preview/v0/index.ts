import type { PreviewConfig } from '@axonpack/preview';

import { configure } from './configure.client';
import { useSupport } from './stores/preview-support.store';
import type { PreviewSupportData } from './types/preview-support.type';
import type { DevtoolsSupportModule } from '../../../core/types/devtools-support.type';

export { configure, useSupport };
export type { PreviewSupportData };
/** @deprecated Import `DevtoolsSupport` from `@axonpack/expo-devtools`. Removed in the next major. */
export type { DevtoolsSupport } from '../../../core/types/devtools-support.type';
export type { DevPreviewServersOptions, PreviewConfig, PreviewS3Config } from '@axonpack/preview';

/**
 * The named exports as one object, so `import PreviewSupport from` and
 * `import * as PreviewSupport from` work the same way. Types are named exports only.
 */
const PreviewSupport = { configure, useSupport } satisfies DevtoolsSupportModule<
  PreviewConfig,
  PreviewSupportData
>;
export default PreviewSupport;

/** @deprecated The old name of the default export. Use `PreviewSupport`. Removed in the next major. */
export const PreviewV0Support = PreviewSupport;
