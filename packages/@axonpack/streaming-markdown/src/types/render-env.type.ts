import type { MarkdownStyleSheet } from '../constants/theme.const';

/** What every rendering component needs, passed down as one prop. */
export interface RenderEnv {
  s: MarkdownStyleSheet;
  openLink: (href: string) => void;
  selectable: boolean;
  showCursor: boolean;
  dark: boolean;
  highlight: boolean;
  allowCopy: boolean;
  onCopy?: (code: string) => void;
  onTaskToggle?: (line: number, checked: boolean) => void;
}
