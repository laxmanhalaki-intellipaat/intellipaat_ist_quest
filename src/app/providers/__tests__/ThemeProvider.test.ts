import { resolveScheme } from '../ThemeProvider';

describe('resolveScheme', () => {
  it('forces light when dark mode is disabled', () => {
    expect(resolveScheme('dark', 'dark', false)).toBe('light');
  });
  it('follows the system when preference is system', () => {
    expect(resolveScheme('system', 'dark', true)).toBe('dark');
    expect(resolveScheme('system', 'light', true)).toBe('light');
    expect(resolveScheme('system', null, true)).toBe('light');
  });
  it('uses an explicit preference', () => {
    expect(resolveScheme('dark', 'light', true)).toBe('dark');
    expect(resolveScheme('light', 'dark', true)).toBe('light');
  });
});
