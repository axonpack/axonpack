import type { Renderers } from '@axonpack/streaming-markdown';

import MathView from './MathView';

// Block math drawn with KaTeX once its closing `$$` is in; until then, and for inline math, the
// package's own Unicode text. A web view can't sit inside a line of native text.
export const mathRenderers = (color: string): Renderers => ({
  mathBlock: (n) =>
    n.open ? undefined : (
      <MathView
        tex={n.value}
        display
        color={color}
        dom={{ matchContents: true, scrollEnabled: false, style: { marginBottom: 12 } }}
      />
    ),
});
