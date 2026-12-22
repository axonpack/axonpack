import { expect, test } from 'vitest';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('font scaling and the line limit reach every root text element', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown
        streaming={false}
        allowFontScaling={false}
        maxFontSizeMultiplier={1.5}
        numberOfLines={2}>
        {'# Title\n\nSome **bold** text.\n\n| a |\n| - |\n| b |'}
      </Markdown>
    );
  });
  // Nested spans inherit from their root Text, so only the roots carry the props.
  const inText = (t: { parent: any }): boolean =>
    !!t.parent && (t.parent.type === Text || inText(t.parent));
  const roots = r.root.findAllByType(Text).filter((t) => !inText(t));
  expect(roots.length).toBeGreaterThan(2);
  for (const t of roots) {
    expect(t.props.numberOfLines).toBe(2);
    expect(t.props.allowFontScaling).toBe(false);
    expect(t.props.maxFontSizeMultiplier).toBe(1.5);
  }
});
