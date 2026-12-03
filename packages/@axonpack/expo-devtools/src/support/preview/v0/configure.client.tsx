import type { PreviewConfig } from '@axonpack/preview';
import type { ReactNode } from 'react';

import { PreviewTab } from './components/app/preview-tab.component';
import { PreviewPanel } from './components/panel/preview-panel.component';
import { PreviewStoreFeed } from './components/shared/preview-store-feed.component';
import { previewAgent } from './constants/preview-agent.const';
import { previewSupportStore } from './stores/preview-support.store';
import type { AgentTopic } from '../../../agent/constants/agent-topics.const';
import { runAction } from '../../../agent/utils/run-action.util';
import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';

/** This entry is for `@axonpack/preview` 0.x. A new major of preview gets its own entry. */
const SUPPORTED_MAJOR = '0';

export const PREVIEW_NOT_INSTALLED =
  "The devtools config sets up preview, but @axonpack/preview isn't installed. Install it with " +
  '`npx expo install @axonpack/preview expo-file-system`, add `@axonpack/preview` to the plugins ' +
  'in app.json, and rebuild the app.';

/** An older 0.x has no `usePreviewListData`, which the DevTools panel is drawn from. */
export const PREVIEW_PANEL_NEEDS_UPDATE =
  'The Preview panel here needs @axonpack/preview 0.8 or later. Update it, or use the Preview tab ' +
  'in the app.';

const majorOf = (version: string) => version.split('.')[0];

export const previewWrongMajor = (version: string) =>
  `The devtools config uses @axonpack/expo-devtools/support/preview/v${SUPPORTED_MAJOR}, which is ` +
  `for @axonpack/preview ${SUPPORTED_MAJOR}.x, but @axonpack/preview ${version} is installed. ` +
  `Import the support from \`@axonpack/expo-devtools/support/preview/v${majorOf(version)}\` ` +
  "instead, and update @axonpack/expo-devtools if it doesn't have that entry yet.";

/**
 * `@axonpack/preview` is an optional peer, so it may not be there. Each `require` sits directly
 * inside the `try` at module scope, for the reasons in `detect-router.service.ts`: Metro then treats
 * a missing package as a throw here rather than a build error, and a package whose own load throws
 * lands in the `catch` too instead of a red box. Only an app that imports this module loads it.
 * The version comes first, so a preview whose own load throws still gets its major checked.
 */
let version: string | undefined;
let preview: typeof import('@axonpack/preview') | undefined;
try {
  version = require('@axonpack/preview/package.json').version;
  preview = require('@axonpack/preview');
} catch {
  // Not installed. `configure` reports it.
}

/**
 * The `>` prompt's `preview`: the support's data, and the topic's actions without `--yes`, since
 * typing the call is the confirmation. An action answers the line the CLI would print, or a promise
 * of it for one that waits, such as a download.
 */
function previewContext(topic: AgentTopic) {
  const act = (action: string, args: string[] = []) => {
    const answer = runAction([topic], { topic: topic.name, action, args, options: { yes: true } });
    return typeof answer === 'string' ? answer : answer.answer;
  };
  return {
    get status() {
      return previewSupportStore.getState().status;
    },
    get previews() {
      return previewSupportStore.getState().previews;
    },
    get servers() {
      return previewSupportStore.getState().servers;
    },
    switch: (id: string) => act('switch', [id]),
    default: () => act('default'),
    download: (id: string) => act('download', [id]),
    update: (id: string) => act('update', [id]),
    delete: (id: string) => act('delete', [id]),
  };
}

/**
 * Sets preview up through the devtools: its provider goes around the app, with the devtools on or
 * off, a Preview tab joins the panel and React Native DevTools, a `preview` topic joins the
 * `devtools` command line tool, and `preview` joins the Console tab's `>` prompt. Pass the result
 * in the devtools config's `supports`.
 *
 * With `@axonpack/preview` missing, or on a major this entry isn't for, it never throws. The
 * devtools log the error with `console.error` at start, and the Preview tab shows it.
 */
export function configure(config: PreviewConfig): DevtoolsSupport {
  const tab = { id: 'preview', title: 'Preview', icon: 'preview' } as const;
  if (version && majorOf(version) !== SUPPORTED_MAJOR) {
    return { ...tab, error: previewWrongMajor(version) };
  }
  // Metro can also hand back a module whose own load failed as undefined or empty.
  if (!preview?.PreviewProvider) return { ...tab, error: PREVIEW_NOT_INSTALLED };
  const loaded = preview;
  const { PreviewProvider, PreviewList } = loaded;
  const topic = previewAgent(config, loaded);
  return {
    ...tab,
    Provider: ({ children }: { children?: ReactNode }) => (
      <PreviewProvider config={config}>
        <PreviewStoreFeed preview={loaded} />
        {children}
      </PreviewProvider>
    ),
    Tab: () => <PreviewTab List={PreviewList} />,
    Panel: () =>
      'usePreviewListData' in loaded ? (
        <PreviewPanel preview={loaded} />
      ) : (
        <p style={{ margin: 16 }}>{PREVIEW_PANEL_NEEDS_UPDATE}</p>
      ),
    topic,
    context: { preview: previewContext(topic) },
  };
}
