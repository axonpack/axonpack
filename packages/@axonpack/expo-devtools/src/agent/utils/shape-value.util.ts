import { countBytes } from './read-path.util';

// Small enough that the shape of a 1 MB request stays under 1 KB.
const DEPTH = 2;
const MAX_LINES = 30;

/**
 * A value's structure with no values in it, one path per line (`response.body: object, 14 keys,
 * 31 KB`), so an agent can choose what to `--pick` without reading the body.
 */
export function shapeValue(value: unknown): string {
  const lines: string[] = [];
  walk(value, '', DEPTH, lines);
  const more = lines.length - MAX_LINES;
  return [...lines.slice(0, MAX_LINES), ...(more > 0 ? [`# ${more} more paths`] : [])].join('\n');
}

function walk(value: unknown, path: string, depth: number, lines: string[]): void {
  const name = path || '.';
  // JSON drops an undefined key, so `get` never shows one either.
  if (value === undefined) return;
  if (value === null) {
    lines.push(`${name}: null`);
    return;
  }
  if (typeof value !== 'object') {
    const size = typeof value === 'string' ? `, ${formatBytes(countBytes(value))}` : '';
    lines.push(`${name}: ${typeof value}${size}`);
    return;
  }
  const array = Array.isArray(value);
  const count = array ? value.length : Object.keys(value).length;
  const what = array ? `array, ${count} items` : `object, ${count} keys`;
  lines.push(`${name}: ${what}, ${formatBytes(countBytes(value))}`);
  if (depth === 0) return;
  // The first item stands for the rest, as list items mostly share one shape.
  const entries = array
    ? value.slice(0, 1).map((each) => ['0', each] as const)
    : Object.entries(value);
  for (const [key, each] of entries) {
    const at = array ? `${path}[${key}]` : path ? `${path}.${key}` : key;
    walk(each, at, depth - 1, lines);
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
