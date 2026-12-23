import { QueryView } from './components/app/query-view.component';
import { QUERY_AGENT } from './constants/query-agent.const';
import { DEFAULT_CLIENT_NAME, queryStore } from './stores/query.store';
import type { TanstackQuerySupportConfig } from './types/query.type';
import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';

/**
 * Sets the Query tab up: the tab joins the panel and a `query` topic joins the `devtools` command
 * line tool. Pass the result in the devtools config's `supports`.
 *
 * This support loads no package and checks no version: the tab only calls a `QueryClient` it was
 * handed, so it can never be missing. The entry is `v5` because the tab reads v5's `pending`
 * status, which v4 calls `loading`.
 */
export function configure(config: TanstackQuerySupportConfig = {}): DevtoolsSupport {
  const clients = config.clients?.length
    ? config.clients
    : config.client
      ? [{ name: DEFAULT_CLIENT_NAME, client: config.client }]
      : [];
  const unique = clients.filter(
    ({ name }, i) => clients.findIndex((other) => other.name === name) === i
  );
  if (unique.length < clients.length) {
    console.error(
      '@axonpack/expo-devtools: the Query support needs unique client names, repeats ignored.'
    );
  }
  queryStore.setClients(unique);
  return { id: 'query', title: 'Query', icon: 'cached', Tab: QueryView, topic: QUERY_AGENT };
}
