import { expect, test, vi } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const on = { extensions: ['frontmatter' as const] };
const types = (src: string, o = {}) => parse(src, { ...on, ...o }).blocks.map((b) => b.type);

test('frontmatter is a block of its own, only on the first line and only when turned on', () => {
  const { blocks } = parse('---\ntitle: Hi\ntags: [a]\n---\n# Body', on);
  expect(blocks[0]).toEqual({
    type: 'frontmatter',
    key: 'b0',
    value: 'title: Hi\ntags: [a]',
    open: false,
  });
  expect(blocks[1].type).toBe('heading');
  expect(types('---\na: 1\n...\ntext')).toEqual(['frontmatter', 'paragraph']);
  expect(types('---\na: 1\n---', { extensions: [] })).toEqual(['rule', 'heading']);
  expect(types('text\n\n---\na: 1\n---')).not.toContain('frontmatter');
  expect(types('> ---\n> a\n> ---')).toEqual(['blockquote']);
});

test('while streaming an open one hides what follows; a finished text makes it a rule', () => {
  expect(types('---\ntitle: H')).toEqual(['frontmatter']);
  expect(types('---\nnot closed', { streaming: false })).toEqual(['rule', 'paragraph']);
});

test('render: nothing is drawn, and onFrontmatter gets the YAML once it closes', () => {
  const seen = vi.fn();
  let r!: ReturnType<typeof create>;
  const doc = '---\ntitle: Hi\n---\nBody';
  act(() => {
    r = create(
      <Markdown extensions={['frontmatter']} onFrontmatter={seen}>
        {doc.slice(0, 10)}
      </Markdown>
    );
  });
  expect(seen).not.toHaveBeenCalled();
  act(() => {
    r.update(
      <Markdown extensions={['frontmatter']} onFrontmatter={seen}>
        {doc}
      </Markdown>
    );
  });
  expect(seen).toHaveBeenCalledWith('title: Hi');
  expect(JSON.stringify(r.toJSON())).not.toContain('title');
});
