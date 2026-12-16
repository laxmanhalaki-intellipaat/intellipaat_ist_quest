import { autoIndent, insertAt, tokenizePython } from '../pythonSyntax';

describe('tokenizePython', () => {
  it('colours keywords, called names, numbers, strings and comments', () => {
    const t = tokenizePython(
      'def solve(nums):\n    return sorted(set(nums))  # ok\nx = "a" + 3',
    );
    const kinds = (kind: string) =>
      t.filter(x => x.kind === kind).map(x => x.text.trim());
    expect(kinds('keyword')).toEqual(['def', 'return']);
    expect(kinds('function')).toEqual(['solve', 'sorted', 'set']);
    expect(kinds('number')).toEqual(['3']);
    expect(kinds('string')).toEqual(['"a"']);
    expect(kinds('comment')).toEqual(['# ok']);
  });

  it('round-trips the source text', () => {
    const src = 'print(solve([3, 1, 4, 1, 5]))\n\n';
    expect(
      tokenizePython(src)
        .map(x => x.text)
        .join(''),
    ).toBe(src);
  });
});

describe('autoIndent', () => {
  it('indents one level after a colon', () => {
    expect(autoIndent('def f():', 'def f():\n')).toEqual({
      text: 'def f():\n    ',
      cursor: 13,
    });
  });
  it('keeps the current indent', () => {
    expect(autoIndent('    x = 1', '    x = 1\n')).toEqual({
      text: '    x = 1\n    ',
      cursor: 14,
    });
  });
  it('ignores other edits', () => {
    expect(autoIndent('x = 1', 'x = 12')).toBeNull();
    expect(autoIndent('x = 1', 'x = 1\n')).toBeNull();
  });
});

it('insertAt replaces the selection', () => {
  expect(insertAt('ab', { start: 1, end: 1 }, '()')).toEqual({
    text: 'a()b',
    cursor: 3,
  });
});
