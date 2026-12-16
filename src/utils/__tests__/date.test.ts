import {
  dayLabel,
  daysBetween,
  formatTime12,
  formatTimeRange,
  relativeDayLabel,
  toDateKey,
} from '../date';

const NOW = '2026-09-30T10:00:00';

describe('date utils', () => {
  it('toDateKey / daysBetween ignore time of day', () => {
    expect(toDateKey('2026-10-07T23:30:00')).toBe('2026-10-07');
    expect(daysBetween('2026-09-30T23:59:00', '2026-10-01T00:01:00')).toBe(1);
  });

  it('formats times', () => {
    expect(formatTimeRange('09:00', '10:00')).toBe('09:00 – 10:00');
    expect(formatTime12('2026-10-07T14:00:00')).toBe('2:00 PM');
    expect(formatTime12('2026-10-07T09:05:00')).toBe('9:05 AM');
  });

  it.each([
    ['2026-09-30', 'Today'],
    ['2026-10-01', 'Tomorrow'],
    ['2026-09-29', 'Yesterday'],
    ['2026-10-23', 'Fri, 23 Oct'],
  ])('dayLabel(%s) → %s', (d, label) => {
    expect(dayLabel(d, NOW)).toBe(label);
  });

  // Values from the Home design (today = 30 Sep 2026)
  it.each([
    ['2026-09-30T18:00:00', 'Today'],
    ['2026-10-01T09:00:00', 'Tomorrow'],
    ['2026-10-03T09:00:00', 'In 3 days'],
    ['2026-10-07T14:00:00', 'In 1 wk'],
    ['2026-10-10T17:00:00', 'In 10 days'],
    ['2026-10-14T10:00:00', 'In 2 wks'],
    ['2026-10-15T10:00:00', 'In 2 wks'],
    ['2026-10-21T10:00:00', 'In 3 wks'],
    ['2026-09-29T10:00:00', 'Ended'],
  ])('relativeDayLabel(%s) → %s', (d, label) => {
    expect(relativeDayLabel(d, NOW)).toBe(label);
  });
});
