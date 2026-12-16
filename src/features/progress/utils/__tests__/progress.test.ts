import { formatXp, toWeeks } from '../progress';

describe('progress utils', () => {
  it('formats XP with grouping and an optional sign', () => {
    expect(formatXp(2480)).toBe('2,480');
    expect(formatXp(20, true)).toBe('+20');
    expect(formatXp(-20, true)).toBe('-20');
    expect(formatXp(-20)).toBe('-20');
  });

  it('splits days into weeks of 7', () => {
    const weeks = toWeeks(Array.from({ length: 140 }, (_, i) => i));
    expect(weeks).toHaveLength(20);
    expect(weeks.every(w => w.length === 7)).toBe(true);
    expect(toWeeks([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
  });
});
