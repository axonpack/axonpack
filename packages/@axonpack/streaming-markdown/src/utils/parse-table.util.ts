/** GFM tables: a header row, a delimiter row such as `| :-- | --: |`, then body rows. */

const DELIMITER = /^ {0,3}\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
/** A delimiter row that is still being typed, such as `| --- | :-`. */
const PARTIAL_DELIMITER = /^ {0,3}\|[\s:|-]*$/;

/** Splits a row on `|`, keeping `\|` and pipes inside code spans as text. */
export function splitRow(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let code = false;
  const src = line.trim().replace(/^\|/, '');
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (c === '\\' && src[i + 1] === '|') {
      cur += '|';
      i += 1;
    } else if (c === '`') {
      code = !code;
      cur += c;
    } else if (c === '|' && !code) {
      cells.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim() || !src.endsWith('|')) cells.push(cur.trim());
  return cells;
}

const alignOf = (cell: string) => {
  const l = cell.startsWith(':');
  const r = cell.endsWith(':');
  return l && r ? 'center' : r ? 'right' : l ? 'left' : undefined;
};

export interface TableMatch {
  align: ('left' | 'center' | 'right' | undefined)[];
  head: string[];
  rows: string[][];
  /** The line after the table. */
  end: number;
  open: boolean;
}

/**
 * The table starting at `lines[i]`, or undefined. `growing` says the text after the header is the
 * end of a document that is still arriving: then a header alone, or with half its delimiter row,
 * already shows as a table instead of flashing as a paragraph. Only a header starting with `|`
 * qualifies, so a sentence with a pipe in it isn't mistaken for one.
 */
export function matchTable(
  lines: string[],
  i: number,
  growing: (from: number) => boolean,
  startsBlock: (line: string) => boolean
): TableMatch | undefined {
  const header = lines[i];
  if (!header.includes('|')) return undefined;
  const head = splitRow(header);
  const next = lines[i + 1];
  const pipeFirst = header.trimStart().startsWith('|');

  const delims = next === undefined ? [] : splitRow(next);
  const whole = next !== undefined && DELIMITER.test(next) && delims.length === head.length;
  if (!whole) {
    const partial =
      pipeFirst &&
      (next === undefined || next.trim() === '' || PARTIAL_DELIMITER.test(next)) &&
      growing(next === undefined || next.trim() === '' ? i + 1 : i + 2);
    if (!partial) return undefined;
    return {
      align: head.map(() => undefined),
      head,
      rows: [],
      end: next === undefined || next.trim() === '' ? i + 1 : i + 2,
      open: true,
    };
  }

  const rows: string[][] = [];
  let j = i + 2;
  while (j < lines.length && lines[j].trim() !== '' && !startsBlock(lines[j])) {
    const cells = splitRow(lines[j]);
    rows.push(head.map((_, c) => cells[c] ?? ''));
    j += 1;
  }
  return { align: delims.map(alignOf), head, rows, end: j, open: growing(j) };
}
