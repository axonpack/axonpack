import type { ComponentType } from 'react';

import { safeUrl, type UrlRules } from './safe-url.util';

/**
 * `react-native-svg` is an optional peer, loaded like the highlighter: without it an SVG image
 * shows as a link to the file.
 */
let svg:
  | { SvgXml: ComponentType<{ xml: string; width: number; height: number; onError?: () => void }> }
  | undefined;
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

/**
 * SVG through the same rules as the HTML subset before `SvgXml` sees it: script, style and
 * foreignObject go with their contents, the animation elements go (`set` and `animate` can write a
 * `javascript:` href), event and `style` attributes go, and every `href` or `xlink:href` passes
 * `safeUrl` as an image, so the app's `allowUrl` decides any fetch (a `#id` inside the file is kept).
 * One that fails is removed. A root with a plain `width` and `height` (numbers or `px`) but no
 * `viewBox` gets `viewBox="0 0 w h"`, so the drawing scales to the box instead of staying that size.
 */
export function sanitizeSvg(xml: string, rules: UrlRules): string {
  return addViewBox(xml)
    .replace(/<(script|style|foreignObject|set|animate\w*)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|foreignObject|set|animate\w*)\b[^>]*\/>/gi, '')
    .replace(/<(script|style|foreignObject|set|animate\w*)\b[\s\S]*$/i, '')
    .replace(/\s+(?:on[\w-]*|style)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(\s(?:xlink:)?href\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi, (all, attr, a, b) => {
      const url = (a ?? b).trim();
      if (url.startsWith('#')) return all;
      const safe = safeUrl(url, 'image', rules);
      return safe ? `${attr}"${safe.replace(/"/g, '&quot;')}"` : '';
    });
}

function addViewBox(xml: string): string {
  return xml.replace(/<svg\b[^>]*>/i, (root) => {
    if (/\sviewBox\s*=/i.test(root)) return root;
    const size = (name: string) =>
      root.match(
        new RegExp(`\\s${name}\\s*=\\s*["']\\s*(\\d+(?:\\.\\d+)?)(?:px)?\\s*["']`, 'i')
      )?.[1];
    const [w, h] = [size('width'), size('height')];
    return w && h ? root.replace(/<svg\b/i, `$& viewBox="0 0 ${w} ${h}"`) : root;
  });
}
