import {
  formatClock,
  secondsLeft,
  sectionIndexOf,
  summarize,
} from '../attempt';

const SECTIONS = [
  { letter: 'A', name: 'Concepts', from: 0, to: 8 },
  { letter: 'B', name: 'Read the code', from: 8, to: 12 },
];

describe('attempt utils', () => {
  it('formats the clock as MM:SS and never goes negative', () => {
    expect(formatClock(1805)).toBe('30:05');
    expect(formatClock(59.9)).toBe('00:59');
    expect(formatClock(-4)).toBe('00:00');
    // a paper with no time limit can be open for days
    expect(formatClock(2 * 86_400 + 5 * 3600 + 60)).toBe('2d 5h');
  });

  it('counts whole seconds left, rounding up', () => {
    expect(secondsLeft(10_500, 10_000)).toBe(1);
    expect(secondsLeft(70_000, 10_000)).toBe(60);
    expect(secondsLeft(5_000, 10_000)).toBe(0);
  });

  it('finds the section of a question', () => {
    expect(sectionIndexOf(0, SECTIONS)).toBe(0);
    expect(sectionIndexOf(7, SECTIONS)).toBe(0);
    expect(sectionIndexOf(8, SECTIONS)).toBe(1);
    expect(sectionIndexOf(99, SECTIONS)).toBe(0);
  });

  it('summarises answered, unanswered and flagged', () => {
    expect(
      summarize(12, { 0: 1, 3: 2, 20: 0 }, { 1: true, 2: false, 5: true }),
    ).toEqual({
      answered: 2,
      unanswered: 10,
      flagged: 2,
    });
  });
});
