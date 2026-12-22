const ALLOWED = new Set(['http', 'https', 'mailto', 'tel']);

/**
 * `absolute` links may be opened by the system, `relative` ones belong to the app's own router, and
 * `blocked` ones (javascript:, data: and any other scheme) are never made into links. Browsers
 * ignore whitespace and control characters inside a scheme, so those are removed before the check.
 */
export function linkKind(href: string): 'absolute' | 'relative' | 'blocked' {
  // eslint-disable-next-line no-control-regex
  const scheme = href.replace(/[\s\u0000-\u001f]/g, '').match(/^([a-z][a-z0-9+.-]*):/i);
  if (!scheme) return 'relative';
  return ALLOWED.has(scheme[1].toLowerCase()) ? 'absolute' : 'blocked';
}
