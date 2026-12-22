import { expect, test } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const render = (text: string, props: object = {}) => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown {...props}>{text}</Markdown>);
  });
  return r;
};

test('a details summary is labelled with its words, without the arrow', () => {
  const r = render('<details>\n<summary>Why **this**?</summary>\n\nBody\n</details>', {
    extensions: ['html'],
    streaming: false,
  });
  expect(r.root.findAll((n) => n.props.accessibilityLabel === 'Why this?').length).toBeGreaterThan(
    0
  );
});

test('a code block names its language, and the caret after it is hidden', () => {
  const r = render('```ts\nconst x = 1;', { cursor: true });
  expect(r.root.findAll((n) => n.props.accessibilityLabel === 'ts code').length).toBeGreaterThan(0);
  const caret = r.root.findAll((n) => n.props.importantForAccessibility === 'no');
  expect(caret.length).toBeGreaterThan(0);
});
