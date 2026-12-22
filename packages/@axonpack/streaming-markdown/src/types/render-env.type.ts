import type { ComponentType, ReactNode } from 'react';

import type { MarkdownPalette, MarkdownStyleSheet } from '../constants/theme.const';
import type { BlockNode, InlineNode, InlinePlugin } from './markdown.type';
import type { UrlRules } from '../utils/safe-url.util';

export interface ImageSource {
  uri: string;
  headers?: Record<string, string>;
}

/** Turns an image's address into what to load. Return undefined to use the normal rules. */
export type ImageResolver = (
  src: string
) => string | ImageSource | undefined | Promise<string | ImageSource | undefined>;

/**
 * Draws one node in place of the built-in element. `children` is the node's content already drawn
 * (for nodes that have children), and `renderDefault` draws the built-in element, so a renderer can
 * wrap it. Return undefined to keep the built-in one.
 */
export type NodeRenderer<N> = (
  node: N,
  parts: { children?: ReactNode; renderDefault: () => ReactNode }
) => ReactNode | undefined;

/** A renderer per node type, block and inline. */
export type Renderers = {
  [T in BlockNode['type']]?: NodeRenderer<Extract<BlockNode, { type: T }>>;
} & {
  [T in InlineNode['type']]?: NodeRenderer<Extract<InlineNode, { type: T }>>;
};

/**
 * The app's own components by tag name. Each gets the tag's attributes as string props, with any
 * address (`src`, `href`, `poster`, `uri`, `url`) already through the URL rules, and the markdown
 * between its tags as `children`.
 */
export type EmbedComponents = Record<string, ComponentType<any>>;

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
  allowSvgPreview: boolean;
  onCopy?: (code: string) => void;
  urlRules: UrlRules;
  resolveImage?: ImageResolver;
  imageHeaders?: Record<string, string>;
  onTaskToggle?: (line: number, checked: boolean) => void;
  renderers?: Renderers;
  onLinkLongPress?: (href: string) => void;
  plugins?: InlinePlugin[];
  components?: EmbedComponents;
  streaming: boolean;
  holdUntilDone?: ('code' | 'table')[];
  /** Spread on every text element: font scaling and the line limit. */
  textProps: TextLimits;
}

export interface TextLimits {
  allowFontScaling?: boolean;
  maxFontSizeMultiplier?: number;
  numberOfLines?: number;
}
