import { CodeHighlight, JsonTree, XmlTree } from '@axonpack/react-pretty-print';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { MONOSPACE } from '../../../core/constants/typography.const';
import { themeStore, useThemeStore } from '../../../core/stores/theme.store';
import { prettyPrintTheme } from '../../../core/utils/pretty-print-theme.util';
import { textPreviewFor } from '../utils/text-preview.util';

const PRIMITIVES = { View, Text, Pressable };

/** A text file in the sheet: JSON and XML as trees, anything else highlighted by its extension. */
export function TextPreview({ name, text }: { name: string; text: string }) {
  const palette = useThemeStore(themeStore.getPalette);
  // The shared theme names a browser's font stack, which a native `Text` can't resolve.
  const theme = useMemo(() => ({ ...prettyPrintTheme(palette), fontFamily: MONOSPACE }), [palette]);
  const preview = useMemo(() => textPreviewFor(name, text), [name, text]);

  if (preview.kind === 'json') {
    return <JsonTree primitives={PRIMITIVES} value={preview.value} theme={theme} />;
  }
  if (preview.kind === 'xml') {
    return <XmlTree primitives={PRIMITIVES} source={text} theme={theme} />;
  }
  return (
    <CodeHighlight primitives={PRIMITIVES} code={text} language={preview.language} theme={theme} />
  );
}
