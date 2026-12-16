import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { OnboardingScreen } from '../OnboardingScreen';

const mockReset = jest.fn();
const mockGoBack = jest.fn();
let mockParams: { replay?: boolean } | undefined;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    reset: mockReset,
    goBack: mockGoBack,
    navigate: jest.fn(),
  }),
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  mockReset.mockClear();
  mockGoBack.mockClear();
  mockParams = undefined;
});

it('walks the three slides and finishes on Get started', async () => {
  const { store } = await renderWithProviders(<OnboardingScreen />);
  expect(screen.getByText('Practise, compete, level up')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('onboarding.next'));
  await fireEvent.press(screen.getByTestId('onboarding.next'));
  expect(screen.getByText('Get started')).toBeTruthy();
  expect(screen.queryByTestId('onboarding.skip')).toBeNull();
  await fireEvent.press(screen.getByTestId('onboarding.next'));
  expect(store.getState().preferences.onboardingSeen).toBe(true);
  expect(mockReset).toHaveBeenCalledWith({
    index: 0,
    routes: [{ name: 'SignIn' }],
  });
});

it('Skip ends it straight away', async () => {
  const { store } = await renderWithProviders(<OnboardingScreen />);
  await fireEvent.press(screen.getByTestId('onboarding.skip'));
  expect(store.getState().preferences.onboardingSeen).toBe(true);
  expect(mockReset).toHaveBeenCalled();
});

it('replayed from Account: ends on Done and goes back', async () => {
  mockParams = { replay: true };
  await renderWithProviders(<OnboardingScreen />);
  await fireEvent.press(screen.getByTestId('onboarding.next'));
  await fireEvent.press(screen.getByTestId('onboarding.next'));
  expect(screen.getByText('Done')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('onboarding.next'));
  expect(mockGoBack).toHaveBeenCalled();
  expect(mockReset).not.toHaveBeenCalled();
});
