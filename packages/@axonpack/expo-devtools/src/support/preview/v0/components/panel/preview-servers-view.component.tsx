import type { PreviewListItem, PreviewListLabels, Running } from '@axonpack/preview';

import { PreviewHosts } from './preview-hosts.component';

type PreviewModule = typeof import('@axonpack/preview');

/**
 * Preview's dev servers card as a table: what each server is, with the card's chips and its
 * Switch, then the hosts the look asks, with Add a host.
 */
export function PreviewServersView({
  items,
  labels,
  running,
  alive,
  defaultServer,
  selectedKey,
  preview,
  onSelect,
}: {
  items: PreviewListItem[];
  labels: PreviewListLabels;
  running: Running;
  alive: string[] | null;
  defaultServer: string | null;
  selectedKey: string | null;
  preview: PreviewModule;
  onSelect: (key: string) => void;
}) {
  const same = preview.sameServer;
  const ours = items.slice(
    0,
    items.findIndex((item) => item.type === 'previews-header')
  );
  const servers = ours.filter((item) => item.type === 'dev-server');
  const header = ours.find((item) => item.type === 'dev-servers-header');

  return (
    <>
      <div className="axonpack-pv-group">
        <span>{labels.devPreviewServersHint}</span>
        {header?.scanning && <span>{labels.scanning}</span>}
      </div>
      {header?.error && (
        <p className="axonpack-pv-hint" data-tone="danger">
          {header.error}
        </p>
      )}
      <div className="axonpack-net-grid axonpack-pv-servers">
        {servers.length > 0 && (
          <div className="axonpack-net-row axonpack-net-head">
            <span>Server</span>
            <span data-col="branch">{labels.branch}</span>
            <span>Status</span>
            <span />
          </div>
        )}
        {servers.map(({ key, server }) => {
          const active = preview.runsFromServer(running, server.hostPort);
          const isDefault = defaultServer !== null && same(server.hostPort, defaultServer);
          const offline = alive !== null && !alive.some((at) => same(at, server.hostPort));
          const title = server.announced
            ? server.title
            : isDefault
              ? labels.defaultServerTitle
              : server.hostPort;
          const chips = [
            active && { text: labels.active, tone: 'active' },
            offline && { text: labels.offline, tone: 'error' },
            isDefault && title !== labels.defaultServerTitle && { text: labels.defaultServerChip },
            server.compatible === false && { text: labels.localIncompatible, tone: 'warning' },
            server.compatible === null && { text: labels.localUnknownBuild },
          ].filter((chip) => chip !== false);
          return (
            <div
              key={key}
              className="axonpack-net-row"
              data-selected={key === selectedKey || undefined}
              onClick={() => onSelect(key)}>
              <span title={server.hostPort}>
                {title}
                {title !== server.hostPort && (
                  <span className="axonpack-pv-sub">{server.hostPort}</span>
                )}
              </span>
              <span data-col="branch" title={server.branch ?? undefined}>
                {server.branch ?? '-'}
              </span>
              <span
                className="axonpack-pv-status"
                title={chips.map((chip) => chip.text).join(', ')}>
                {chips.map((chip) => (
                  <span key={chip.text} className="axonpack-pv-chip" data-tone={chip.tone}>
                    {chip.text}
                  </span>
                ))}
              </span>
              <span className="axonpack-pv-act">
                {!active && (
                  // The click reaches the row too, since a tab can't stop it in time, so the row opens.
                  <button
                    className="axonpack-nav-text-button"
                    title={labels.switchToServerHint}
                    onClick={() => preview.devPreviewServersStore.switchTo(server)}>
                    {labels.switchTo}
                  </button>
                )}
              </span>
            </div>
          );
        })}
      </div>
      {ours.map((item) =>
        item.type === 'hint' ? (
          <p key={item.key} className="axonpack-pv-hint" data-tone={item.tone}>
            {labels[item.hint]}
          </p>
        ) : null
      )}
      {ours.map((item) =>
        item.type === 'dev-server-hosts' ? (
          <PreviewHosts
            key={item.key}
            hosts={item.hosts}
            allowCustomHosts={item.allowCustomHosts}
            labels={labels}
            preview={preview}
          />
        ) : null
      )}
    </>
  );
}
