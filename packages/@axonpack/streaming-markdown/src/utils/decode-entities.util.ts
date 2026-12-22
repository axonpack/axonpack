const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  copy: '\u00a9',
  reg: '\u00ae',
  trade: '\u2122',
  hellip: '\u2026',
  mdash: '\u2014',
  ndash: '\u2013',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  bull: '\u2022',
  times: '\u00d7',
  middot: '\u00b7',
  deg: '\u00b0',
  laquo: '\u00ab',
  raquo: '\u00bb',
  larr: '\u2190',
  rarr: '\u2192',
};

/** Decode one entity body (the part between `&` and `;`), or return undefined if unknown. */
export function decodeEntity(body: string): string | undefined {
  if (body[0] !== '#') return NAMED[body.toLowerCase()];
  const code =
    body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
  if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return undefined;
  return String.fromCodePoint(code);
}
