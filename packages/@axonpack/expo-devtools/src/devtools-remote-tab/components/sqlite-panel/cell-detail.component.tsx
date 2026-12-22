import { COPY_ATTRIBUTE } from '@axonpack/react-native-devtools-tab';

import { formatCell } from '../../../features/sqlite/utils/format-cell.util';

/** The whole value of one cell, as the Storage tab's Raw tab shows a key. */
export function CellDetail({
  column,
  value,
  onClose,
}: {
  column: string;
  value: unknown;
  onClose: () => void;
}) {
  const text = formatCell(value);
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
        <span className="axonpack-net-detail-title">{column}</span>
      </div>
      <div className="axonpack-net-detail-body">
        <div className="axonpack-sto-tools">
          <span>{`${text.length} characters`}</span>
          <button
            className="axonpack-net-button"
            data-icon="copy"
            title="Copy value"
            {...{ [COPY_ATTRIBUTE]: text }}
          />
        </div>
        <pre className="axonpack-net-code">{text}</pre>
      </div>
    </div>
  );
}
