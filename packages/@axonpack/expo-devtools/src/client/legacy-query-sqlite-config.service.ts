import type { DevtoolsSupport } from '../core/types/devtools-support.type';
import type { SQLiteSupportConfig } from '../support/sqlite/v3/types/sqlite.type';
import type { TanstackQuerySupportConfig } from '../support/tanstack-query/v5/types/query.type';

export const setTwice = (key: string, title: string, entry: string) =>
  `The devtools config sets the deprecated \`${key}\` key and also has a ${title} support in ` +
  `\`supports\`. The support is used and the \`${key}\` key is ignored. Move its options into ` +
  `\`configure()\` from \`@axonpack/expo-devtools/support/${entry}\` and drop the key.`;

/**
 * The bridge from the deprecated `query` and `sqlite` config keys to the Query and SQLite supports.
 * A key that would have shown its tab adds what the support's own `configure()` returns, so both
 * ways run the same code. A support of the same id already in `supports` wins. Remove with the keys
 * in the next major.
 */
export function withLegacyQueryAndSQLite(
  supports: DevtoolsSupport[],
  query: TanstackQuerySupportConfig | undefined,
  sqlite: SQLiteSupportConfig | undefined
): { supports: DevtoolsSupport[]; errors: string[] } {
  const errors: string[] = [];
  const has = (id: string) => supports.some((support) => support.id === id);
  let result = supports;
  // Only what used to show the tab: a client, or a database or a client to open one by name.
  if (query?.client || query?.clients?.length) {
    if (has('query')) errors.push(setTwice('query', 'Query', 'tanstack-query/v5'));
    else {
      // Required here rather than imported, so an app on neither way never evaluates the tab's code.
      const { configure } =
        require('../support/tanstack-query/v5/configure.client') as typeof import('../support/tanstack-query/v5/configure.client');
      result = [...result, configure(query)];
    }
  }
  if (sqlite?.databases?.length || sqlite?.client) {
    if (has('sqlite')) errors.push(setTwice('sqlite', 'SQLite', 'sqlite/v3'));
    else {
      const { configure } =
        require('../support/sqlite/v3/configure.client') as typeof import('../support/sqlite/v3/configure.client');
      result = [...result, configure(sqlite)];
    }
  }
  return { supports: result, errors };
}
