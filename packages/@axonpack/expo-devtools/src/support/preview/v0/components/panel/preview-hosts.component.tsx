import type { DevServerHost, PreviewListLabels } from '@axonpack/preview';
import { useState } from 'react';

import { SyncedInput } from '../../../../../devtools-remote-tab/components/network-panel/synced-input.component';

type PreviewModule = typeof import('@axonpack/preview');

const SOURCE: Record<DevServerHost['source'], string> = {
  'built-in': 'this computer',
  app: 'from the app config',
  user: 'added on this device',
};

/**
 * The hosts the dev servers look asks, as in preview's Hosts row: only one added on the device can
 * be removed. Add a host checks the text with preview's own rules and words, and Enter adds too.
 */
export function PreviewHosts({
  hosts,
  allowCustomHosts,
  labels,
  preview,
}: {
  hosts: DevServerHost[];
  allowCustomHosts: boolean;
  labels: PreviewListLabels;
  preview: PreviewModule;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = () => {
    const result = preview.hostToAdd(text, hosts, labels);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    preview.devPreviewServersStore.addHost(result.host);
    setText('');
    setError(null);
  };

  return (
    <div className="axonpack-pv-hosts">
      <div className="axonpack-pv-group">
        <strong>{labels.hosts}</strong>
        <span>{hosts.length}</span>
      </div>
      {hosts.map((host) => {
        const name = preview.formatHost(host);
        return (
          <div key={`${host.source}:${name}`} className="axonpack-pv-host">
            <span>{name}</span>
            <span className="axonpack-pv-sub">{SOURCE[host.source]}</span>
            <span className="axonpack-net-spacer" />
            {host.source === 'user' && (
              <button
                className="axonpack-net-button"
                data-icon="cross"
                title={labels.removeHost.replace('{host}', name)}
                aria-label={labels.removeHost.replace('{host}', name)}
                onClick={() => preview.devPreviewServersStore.removeHost(host)}
              />
            )}
          </div>
        );
      })}
      {allowCustomHosts && (
        <>
          <div
            className="axonpack-pv-add"
            onKeyDown={(event: { key?: string }) => {
              if (event.key === 'Enter') add();
            }}>
            <span className="axonpack-net-filter">
              <SyncedInput
                value={text}
                onChange={(next) => {
                  setText(next);
                  setError(null);
                }}
                placeholder={labels.addHostPlaceholder}
                label={labels.addHost}
              />
            </span>
            <button className="axonpack-nav-text-button" onClick={add}>
              {labels.addHostConfirm}
            </button>
          </div>
          <p className="axonpack-pv-add-note" data-error={error ? true : undefined}>
            {error ?? labels.addHostHint}
          </p>
        </>
      )}
    </div>
  );
}
