import type { ReactNode } from 'react';

/** A side pane in the Network panel's style: close, a title, its own buttons, then the body. */
export function PanelPane({
  title,
  onClose,
  actions,
  children,
}: {
  title: string;
  onClose: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="axonpack-net-detail">
      <div className="axonpack-net-detail-bar">
        <button
          className="axonpack-net-button axonpack-net-detail-close"
          data-icon="cross"
          title="Close"
          aria-label="Close"
          onClick={onClose}
        />
        <span className="axonpack-net-detail-title">{title}</span>
        <span className="axonpack-net-spacer" />
        {actions}
      </div>
      <div className="axonpack-net-detail-body">{children}</div>
    </div>
  );
}
