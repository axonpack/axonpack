import { expect, test } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('the cursor shows once, after the last item of a list', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown cursor>{'1. one\n2. two\n3. thr'}</Markdown>);
  });
  const json = JSON.stringify(r.toJSON());
  expect(json.split('▋')).toHaveLength(2);
  expect(json.indexOf('▋')).toBeGreaterThan(json.indexOf('thr'));
});
