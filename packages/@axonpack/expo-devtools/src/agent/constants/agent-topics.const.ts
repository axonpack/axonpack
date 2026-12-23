import { AI_USAGE_AGENT } from '../../features/ai-usage/constants/ai-usage-agent.const';
import { CONSOLE_AGENT } from '../../features/console/constants/console-agent.const';
import { CONTEXT_AGENT } from '../../features/console/constants/context-agent.const';
import { CRASH_AGENT } from '../../features/crash/constants/crash-agent.const';
import { NAVIGATION_AGENT } from '../../features/navigation/constants/navigation-agent.const';
import { NETWORK_AGENT } from '../../features/network/constants/network-agent.const';
import { PERFORMANCE_AGENT } from '../../features/performance/constants/performance-agent.const';
import { QUERY_AGENT } from '../../support/tanstack-query/v5/constants/query-agent.const';
import { STORAGE_AGENT } from '../../features/storage/constants/storage-agent.const';
import type { AgentQuery } from '../utils/run-query.util';

type FieldGetter<T> = (row: T) => unknown;

/**
 * One feature as the agent CLI sees it. A feature adds one of these in
 * `features/<f>/constants/<f>-agent.const.ts` and one line in `TOPICS`, and every operation in
 * `run-query.util.ts` then works on it with no query code of its own.
 */
export type AgentTopic<T = any> = {
  name: string;
  /** A renamed topic's old name, which still works. `topics` lists only `name`. */
  alias?: string;
  /** What the reply's `#` lines call the topic, when people read it another way than they type it. */
  title?: string;
  /** One line for `devtools topics`. */
  about: string;
  /**
   * Newest first, as every store here keeps them; paging reads arrival order from this. Read from
   * the store, which has already redacted on write, never from a raw source.
   */
  rows: () => readonly T[];
  /** False when the app turned the feature off, so a query says so rather than "0 match". */
  enabled?: () => boolean;
  /** Why it is off, in one line, when `enabled` says so. */
  off?: string;
  /**
   * Runs before the query. A topic whose store fills by an async read (the reply itself is sync)
   * starts that read here and returns what it is waiting for; the reply is then `# wait: <that>`
   * and the CLI asks again.
   */
  prepare?: (query: AgentQuery) => string | undefined;
  /** `id` is what `get` and the cursors look up, and `t` (epoch ms) is what `since` reads. */
  fields: { id: (row: T) => string; t: (row: T) => number | undefined } & Record<
    string,
    FieldGetter<T>
  >;
  /** The columns a list shows when the query names none. */
  show: string[];
  /**
   * Finds the row `get` asks for, in place of looking its id up in `rows`, for a topic whose ids
   * reach further than its rows, such as a dot path. Throws a one-line Error when there is none.
   */
  find?: (id: string) => T;
  /** What `get` prints for a row, when that differs from the row itself. Lists and `--grep` never see it. */
  detail?: (row: T, full: boolean) => unknown;
  /** Why the topic holds no rows, when that is worth a `#` line under an empty list. */
  empty?: () => string | undefined;
  /** A row still in flight. The `next` cursor stops before it, so the next poll sees how it ended. */
  pending?: (row: T) => boolean;
  /** What `devtools <topic> <action> ...` can change in the app, by action name. */
  actions?: Record<string, AgentAction>;
};

/**
 * The options an action can take, as the CLI parsed them. A fixed set, since the CLI has to know
 * which flags take a value; `--body-file` arrives as `body`, read by the CLI.
 */
export type AgentActionOptions = {
  status?: string;
  body?: string;
  contentType?: string;
  header?: string[];
  /** `--where` clauses, the query flag, for an action that acts on every matching row. */
  where?: string[];
  yes?: boolean;
  all?: boolean;
};

export type AgentAction = {
  /** What follows the action name, for a usage error: `<url> [--status <n>]`. */
  usage: string;
  /** How many words may follow the action name: at least the first, at most the second. */
  args: readonly [number, number];
  /** The options it reads. Any other is an error, so a typo never passes as a default. */
  options?: readonly (keyof AgentActionOptions)[];
  /**
   * Throws a one-line Error for a call it refuses. One that waits on the app (a request) answers
   * what it is waiting for and a promise of the finished text, and the CLI asks again until it has it.
   */
  run: (
    args: string[],
    options: AgentActionOptions
  ) => string | { waitingFor: string; answer: Promise<string> };
};

export const TOPICS: AgentTopic[] = [
  NETWORK_AGENT,
  CONSOLE_AGENT,
  CONTEXT_AGENT,
  PERFORMANCE_AGENT,
  STORAGE_AGENT,
  QUERY_AGENT,
  NAVIGATION_AGENT,
  CRASH_AGENT,
  AI_USAGE_AGENT,
];
