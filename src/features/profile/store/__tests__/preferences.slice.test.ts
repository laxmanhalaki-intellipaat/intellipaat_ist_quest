import {
  preferencesReducer,
  themePreferenceChanged,
} from '../preferences.slice';

it('defaults to system and changes theme preference', () => {
  const initial = preferencesReducer(undefined, { type: '@@INIT' });
  expect(initial.theme).toBe('system');
  expect(
    preferencesReducer(initial, themePreferenceChanged('dark')).theme,
  ).toBe('dark');
});
