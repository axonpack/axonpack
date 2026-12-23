import { CodeHighlight, XmlTree } from '@axonpack/react-pretty-print';
import { useMemo } from 'react';

import { themeStore, useThemeStore } from '../../../core/stores/theme.store';
import { prettyPrintTheme } from '../../../core/utils/pretty-print-theme.util';
import { textPreviewFor } from '../../../features/file-system/utils/text-preview.util';
import { JsonTree } from '../network-panel/request-detail/json-tree.component';
import { TAB_PRIMITIVES } from '../network-panel/request-detail/tab-primitives.component';

/** The app's text preview in the pane, drawn the way the Network panel draws a body. */
export function TextPreview({ name, text }: { name: string; text: string }) {
  const palette = useThemeStore(themeStore.getPalette);
  const preview = useMemo(() => textPreviewFor(name, text), [name, text]);

  if (preview.kind === 'json') return <JsonTree value={preview.value} />;
  return (
    <div className="axonpack-json">
      {preview.kind === 'xml' ? (
        <XmlTree primitives={TAB_PRIMITIVES} source={text} theme={prettyPrintTheme(palette)} />
      ) : (
        <CodeHighlight
          primitives={TAB_PRIMITIVES}
          code={text}
          language={preview.language}
          theme={prettyPrintTheme(palette)}
        />
      )}
    </div>
  );
}
