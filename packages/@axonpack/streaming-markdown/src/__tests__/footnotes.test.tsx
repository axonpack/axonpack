import { expect, test } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('one labelled line above a run of footnotes', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown streaming={false}>{'Text[^1][^2].\n\n[^1]: One\n[^2]: Two'}</Markdown>);
  });
  expect(
    r.root.findAll((n) => n.props.accessibilityLabel === 'Footnotes' && typeof n.type !== 'string')
  ).toHaveLength(1);
});
