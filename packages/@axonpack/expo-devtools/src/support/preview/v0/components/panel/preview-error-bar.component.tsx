import type { PreviewListData, PreviewListLabels } from '@axonpack/preview';

/** Preview's error banner as a line under the strip, with its Retry and Dismiss. */
export function PreviewErrorBar({
  failure,
  labels,
  onRetry,
  onDismiss,
}: {
  failure: NonNullable<PreviewListData['failure']>;
  labels: PreviewListLabels;
  onRetry: () => unknown;
  onDismiss: () => void;
}) {
  return (
    <div className="axonpack-pv-error" role="alert">
      <strong>{failure.message}</strong>
      {failure.hint && <span>{failure.hint}</span>}
      <span className="axonpack-net-spacer" />
      {failure.retryable && (
        <button className="axonpack-nav-text-button" onClick={() => onRetry()}>
          {labels.retry}
        </button>
      )}
      <button className="axonpack-nav-text-button" onClick={onDismiss}>
        {labels.dismiss}
      </button>
    </div>
  );
}
