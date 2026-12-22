'use dom';

import type { DOMProps } from 'expo/dom';
import katex from 'katex';
import 'katex/dist/katex.min.css';

// KaTeX in a DOM component: a web view on iOS and Android, plain HTML on the web. The markdown
// package only parses the TeX; this is how an app draws it, through `renderers`.
export default function MathView({
  tex,
  display,
  color,
}: {
  tex: string;
  display: boolean;
  color: string;
  dom?: DOMProps;
}) {
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false });
  return (
    <div
      style={{ color, fontSize: 17, margin: 0, background: 'transparent', overflowX: 'auto' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
