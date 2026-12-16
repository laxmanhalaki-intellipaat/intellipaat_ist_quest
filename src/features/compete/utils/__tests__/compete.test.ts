import {
  capacityRatio,
  clockLabel,
  formatClock,
  isFull,
  withRegistration,
} from '../compete';

describe('formatClock', () => {
  it('formats hours, minutes and seconds', () => {
    expect(formatClock(6138)).toBe('1:42:18');
    expect(formatClock(6138, true)).toBe('01:42:18');
    expect(formatClock(59)).toBe('0:00:59');
  });
  it('never goes below zero', () => {
    expect(formatClock(-5)).toBe('0:00:00');
  });
});

it('clockLabel reads naturally', () => {
  expect(clockLabel(6138)).toBe('1 hour 42 minutes left');
  expect(clockLabel(60)).toBe('1 minute left');
});

describe('capacity', () => {
  it('ratio and full', () => {
    expect(capacityRatio({ taken: 58, total: 80 })).toBeCloseTo(0.725);
    expect(capacityRatio(null)).toBe(0);
    expect(isFull({ taken: 120, total: 120 })).toBe(true);
    expect(isFull({ taken: 0, total: 300 })).toBe(false);
  });
  it('adds a new registration without passing the total', () => {
    expect(withRegistration({ taken: 412, total: 600 }, true)).toEqual({
      taken: 413,
      total: 600,
    });
    expect(withRegistration({ taken: 600, total: 600 }, true)).toEqual({
      taken: 600,
      total: 600,
    });
    expect(withRegistration({ taken: 1, total: 2 }, false)).toEqual({
      taken: 1,
      total: 2,
    });
  });
});
