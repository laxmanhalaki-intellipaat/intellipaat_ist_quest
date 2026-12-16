import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { ProfileScreen } from '../ProfileScreen';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
}));

it('shows the student record from GET /me and the mentor from /quest/mentor', async () => {
  await renderWithProviders(<ProfileScreen />);
  expect(await screen.findByTestId('profile.personal')).toBeTruthy();
  expect(screen.getByTestId('profile.academic')).toBeTruthy();
  expect(screen.getAllByText('Test Student').length).toBeGreaterThan(0);
  expect(screen.getAllByText('2026 to 2030').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Ethan External Mentor').length).toBe(1);
  // no IST API has guardians, the emergency contact or the blood group yet
  expect(screen.queryByTestId('profile.guardians')).toBeNull();
  expect(screen.queryByTestId('profile.emergency')).toBeNull();
});
