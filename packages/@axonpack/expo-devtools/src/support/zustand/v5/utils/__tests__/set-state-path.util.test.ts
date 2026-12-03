import { parseStatePath, parseTypedValue, setAtPath } from '../set-state-path.util';

describe('parseStatePath', () => {
  it('reads dots and indexes', () => {
    expect(parseStatePath('todos[2].done')).toEqual(['todos', '2', 'done']);
    expect(parseStatePath('')).toEqual([]);
  });
});

describe('setAtPath', () => {
  it('copies only the objects along the path', () => {
    const other = { x: 1 };
    const state = { other, todos: [{ done: false }] };
    const next = setAtPath(state, ['todos', '0', 'done'], true) as typeof state;

    expect(next).toEqual({ other, todos: [{ done: true }] });
    expect(next.other).toBe(other);
    expect(Array.isArray(next.todos)).toBe(true);
    expect(state.todos[0].done).toBe(false);
  });

  it('makes missing steps', () => {
    expect(setAtPath({}, ['a', 'b'], 1)).toEqual({ a: { b: 1 } });
  });
});

describe('parseTypedValue', () => {
  it('takes any JSON value and says when it is not JSON', () => {
    expect(parseTypedValue('null')).toEqual({ value: null, ok: true });
    expect(parseTypedValue('')).toEqual({ ok: false });
    expect(parseTypedValue('{')).toEqual({ error: 'The value is not valid JSON.', ok: false });
  });
});
