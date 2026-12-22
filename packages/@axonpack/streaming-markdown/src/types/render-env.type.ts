import type { MarkdownPalette, MarkdownStyleSheet } from '../constants/theme.const';
import type { UrlRules } from '../utils/safe-url.util';

export interface ImageSource {
  uri: string;
  headers?: Record<string, string>;
}

/** Turns an image's address into what to load. Return undefined to use the normal rules. */
export type ImageResolver = (
  src: string
) => string | ImageSource | undefined | Promise<string | ImageSource | undefined>;

/** What every rendering component needs, passed down as one prop. */
export interface RenderEnv {
  s: MarkdownStyleSheet;
  palette: MarkdownPalette;
  openLink: (href: string) => void;
  selectable: boolean;
  showCursor: boolean;
  dark: boolean;
  highlight: boolean;
  allowCopy: boolean;
  allowWrap: boolean;
  onCopy?: (code: string) => void;
  urlRules: UrlRules;
  resolveImage?: ImageResolver;
  imageHeaders?: Record<string, string>;
  onTaskToggle?: (line: number, checked: boolean) => void;
}
