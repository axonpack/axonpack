import type { PrettyPrintTheme } from '@axonpack/react-pretty-print/themes';

import type { MarkdownStyleSheet } from '../constants/theme.const';

/** What every rendering component needs, passed down as one prop. */
export interface RenderEnv {
  s: MarkdownStyleSheet;
  openLink: (href: string) => void;
  selectable: boolean;
  showCursor: boolean;
  codeTheme: PrettyPrintTheme;
  onCopy?: (code: string) => void;
}
