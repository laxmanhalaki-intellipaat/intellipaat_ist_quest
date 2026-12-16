import { formatScore, percent } from '../number';

describe('number utils', () => {
  it('percent rounds and guards zero total', () => {
    expect(percent(45, 50)).toBe(90);
    expect(percent(1, 3)).toBe(33);
    expect(percent(5, 0)).toBe(0);
  });
  it('formatScore', () => {
    expect(formatScore(45, 50)).toBe('45/50');
  });
});
