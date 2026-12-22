import type { ComponentType } from 'react';

/**
 * `react-native-svg` is an optional peer, loaded like the highlighter: without it an SVG image
 * shows as a link to the file.
 */
let svg: { SvgXml: ComponentType<{ xml: string; width: number; height: number }> } | undefined;
try {
  svg = require('react-native-svg');
} catch {}

export const SvgXml = svg?.SvgXml;

export const isSvg = (uri: string) => /\.svg(?:[?#]|$)/i.test(uri);

/** Width over height, from the `viewBox` or the `width` and `height` attributes of the root. */
export function svgRatio(xml: string): number | undefined {
  const root = xml.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const box = root.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  const w = Number(box?.[1] ?? root.match(/\bwidth\s*=\s*["']([\d.]+)/i)?.[1]);
  const h = Number(box?.[2] ?? root.match(/\bheight\s*=\s*["']([\d.]+)/i)?.[1]);
  return w > 0 && h > 0 ? w / h : undefined;
}
