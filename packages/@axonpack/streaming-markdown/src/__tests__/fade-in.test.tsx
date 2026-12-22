import { expect, test } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { FadeIn } from '../components/fade-in.component';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('fadeIn fades only blocks that arrive after the first render', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown fadeIn={100}>{'One\n\nTw'}</Markdown>);
  });
  // `skip` is read once, on mount: blocks there from the first render never fade.
  expect(r.root.findAllByType(FadeIn).map((f) => f.props.skip)).toEqual([true, true]);
  act(() => {
    r.update(<Markdown fadeIn={100}>{'One\n\nTwo\n\nThr'}</Markdown>);
  });
  const fades = r.root.findAllByType(FadeIn);
  expect(fades).toHaveLength(3);
  expect(fades[2].props.skip).toBe(false);
  expect(fades[0].props.ms).toBe(100);
});

test('no FadeIn without the prop', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown>{'One'}</Markdown>);
  });
  expect(r.root.findAllByType(FadeIn)).toHaveLength(0);
});
