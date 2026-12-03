import { useState, type ReactNode } from 'react';

import { SplitResizer } from './network-panel/split-resizer.component';

/** The list's width beside an open pane, and the least a drag leaves it. */
const LIST_WIDTH = 420;
const LIST_MIN = 200;

/**
 * A list that takes the whole width, or sits on the left of a pane with a drag handle between them,
 * as Network and Navigation lay out a request or a move.
 */
export function PanelSplit({ list, pane }: { list: ReactNode; pane: ReactNode }) {
  const [listWidth, setListWidth] = useState(LIST_WIDTH);
  const [resizing, setResizing] = useState(false);
  const open = pane !== null && pane !== undefined && pane !== false;

  return (
    <div className="axonpack-net-main">
      <div
        className="axonpack-net-body"
        style={
          open
            ? {
                flex: 'none',
                width: `max(${LIST_MIN}px, calc(${listWidth}px + var(--net-split-drag, 0px)))`,
              }
            : undefined
        }>
        {list}
      </div>
      {open && (
        <>
          <SplitResizer
            width={listWidth}
            dragging={resizing}
            onStart={() => setResizing(true)}
            onEnd={(delta) => {
              if (delta !== undefined) setListWidth((width) => Math.max(LIST_MIN, width + delta));
              setResizing(false);
            }}
          />
          {pane}
        </>
      )}
    </div>
  );
}
