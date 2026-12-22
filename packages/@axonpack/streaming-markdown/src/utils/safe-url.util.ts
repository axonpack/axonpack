import { linkKind } from './link-kind.util';

/** What a URL is for. Links may be relative (the app routes them); images and embeds may not. */
export type UrlUse = 'link' | 'image' | 'embed';

export interface UrlRules {
  /** Relative image and embed addresses are resolved against this. Links never are. */
  baseUrl?: string;
  /** A last say on every URL that passed the scheme rules. Return false to drop it. */
  allowUrl?: (url: string, use: UrlUse) => boolean;
}

/** `//x`, `/x` and `x` against a base, without `URL`, whose React Native version can't resolve. */
function join(base: string, rel: string) {
  if (rel.startsWith('//')) return `${base.match(/^[a-z][a-z0-9+.-]*:/i)?.[0] ?? 'https:'}${rel}`;
  if (rel.startsWith('/')) return `${base.match(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i)?.[0] ?? ''}${rel}`;
  return base.replace(/[^/]*$/, '') + rel;
}

/**
 * The one gate every URL passes: links, images, and the addresses in HTML tags and embedded
 * components. A blocked scheme (javascript:, data: and the rest) never gets through. Images and
 * embeds load only over http or https, and a relative one needs `baseUrl`.
 */
export function safeUrl(url: string, use: UrlUse, rules: UrlRules): string | undefined {
  const kind = linkKind(url);
  if (kind === 'blocked') return undefined;
  let out = url.trim();
  if (use !== 'link') {
    if (kind === 'relative') {
      if (!rules.baseUrl) return undefined;
      out = join(rules.baseUrl, out);
      if (linkKind(out) !== 'absolute') return undefined;
    }
    if (!/^https?:/i.test(out)) return undefined;
  }
  return !rules.allowUrl || rules.allowUrl(out, use) ? out : undefined;
}
