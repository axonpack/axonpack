import { countBytes } from './read-path.util';
import type { AgentQuery, AgentReply } from './run-query.util';

/**
 * Keeps whole lines up to the byte limit and says what was left out. A list names the row to page
 * on from, as its own `# more:` line would; a `get` names the flags that read less of it.
 */
export function truncateReply(reply: AgentReply, query: AgentQuery, maxBytes: number): AgentReply {
  if (countBytes(reply.text) <= maxBytes || reply.text.startsWith('error:')) return reply;
  const lines = reply.text.split('\n');
  const kept: string[] = [];
  let bytes = 0;
  for (const line of lines) {
    bytes += countBytes(line) + 1;
    if (bytes > maxBytes) break;
    kept.push(line);
  }
  if (query.get !== undefined) {
    kept.push(`# truncated: ${kept.length} of ${lines.length} lines, use --shape or --pick`);
    return { ...reply, text: kept.join('\n') };
  }
  // TSV has a summary and a header line before the rows; JSON lines have neither.
  const head = query.json ? 0 : 2;
  const rows = kept.slice(head).filter((line) => !line.startsWith('#'));
  const last = rows.length ? readRowId(rows[rows.length - 1], query) : undefined;
  const total = reply.matched ?? lines.length - head;
  const how =
    last === undefined || query.sort !== undefined
      ? `use --limit ${Math.max(rows.length, 1)}`
      : `use ${query.after === undefined ? '--before' : '--after'} ${last}`;
  kept.push(`# truncated: ${rows.length} of ${total} rows, ${how}`);
  return { ...reply, text: kept.join('\n') };
}

/** The id of a printed row, when the reply shows its `id` column first, as the default does. */
function readRowId(line: string, query: AgentQuery): string | undefined {
  if (query.json) {
    const id = (JSON.parse(line) as { id?: unknown }).id;
    return typeof id === 'string' ? id : undefined;
  }
  const first = query.fields?.split(',')[0]?.trim();
  return first === undefined || first === 'id' ? line.split('\t')[0] : undefined;
}
