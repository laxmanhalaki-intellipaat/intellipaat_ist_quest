import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { DEMO_RESET_CODE } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import {
  DEMO_USERNAME,
  resetAuthFixtures,
} from '../../../__mocks__/auth.fixtures';
import { ForgotPasswordScreen } from '../ForgotPasswordScreen';

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: mockGoBack }),
  useRoute: () => ({
    key: 'forgot',
    name: 'ForgotPassword',
    params: { login: 'aarav.mehta' },
  }),
}));

beforeEach(() => {
  resetAuthFixtures();
  mockGoBack.mockClear();
});

async function toStep2() {
  await renderWithProviders(<ForgotPasswordScreen />);
  // the username typed on Sign in comes along
  expect(screen.getByTestId('forgot.login').props.value).toBe(DEMO_USERNAME);
  await fireEvent.press(screen.getByTestId('forgot.send'));
  expect(await screen.findByText('Set a new password')).toBeTruthy();
}

describe('ForgotPasswordScreen', () => {
  it('asks for the username first', async () => {
    await renderWithProviders(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByTestId('forgot.login'), '  ');
    await fireEvent.press(screen.getByTestId('forgot.send'));
    expect(
      await screen.findByText('Enter your username or email'),
    ).toBeTruthy();
  });

  it('emails a code, then waits a minute before another can be sent', async () => {
    await toStep2();
    expect(screen.getByText(/emailed a 6-digit code/)).toBeTruthy();
    expect(screen.getByText(/ask for a new code in \d+s/)).toBeTruthy();
    expect(screen.queryByTestId('forgot.resend')).toBeNull();
  });

  it('checks the new password before sending', async () => {
    await toStep2();
    await fireEvent.changeText(screen.getByTestId('forgot.code'), '12');
    await fireEvent.changeText(screen.getByTestId('forgot.new'), 'short');
    await fireEvent.changeText(screen.getByTestId('forgot.confirm'), 'other');
    await fireEvent.press(screen.getByTestId('forgot.reset'));
    expect(
      await screen.findByText('Enter the 6-digit code from the email'),
    ).toBeTruthy();
    expect(screen.getByText('Use at least 8 characters')).toBeTruthy();
    expect(screen.getByText("The passwords don't match")).toBeTruthy();
  });

  it('shows a wrong code on the code field', async () => {
    const { store } = await renderWithProviders(<ForgotPasswordScreen />);
    await fireEvent.press(screen.getByTestId('forgot.send'));
    await screen.findByText('Set a new password');
    await fireEvent.changeText(screen.getByTestId('forgot.code'), '999999');
    await fireEvent.changeText(screen.getByTestId('forgot.new'), 'NewPass123');
    await fireEvent.changeText(
      screen.getByTestId('forgot.confirm'),
      'NewPass123',
    );
    await fireEvent.press(screen.getByTestId('forgot.reset'));
    expect(await screen.findByText(/code is wrong or has expired/)).toBeTruthy();
    expect(store.getState().auth.isLoggedIn).toBe(false);
  });

  it('resets the password and signs the student in', async () => {
    const { store } = await renderWithProviders(<ForgotPasswordScreen />);
    await fireEvent.press(screen.getByTestId('forgot.send'));
    await screen.findByText('Set a new password');
    await fireEvent.changeText(
      screen.getByTestId('forgot.code'),
      DEMO_RESET_CODE,
    );
    await fireEvent.changeText(screen.getByTestId('forgot.new'), 'NewPass123');
    await fireEvent.changeText(
      screen.getByTestId('forgot.confirm'),
      'NewPass123',
    );
    await fireEvent.press(screen.getByTestId('forgot.reset'));
    await waitFor(() => expect(store.getState().auth.isLoggedIn).toBe(true));
  });

  it('back from the code step returns to the username step', async () => {
    await toStep2();
    await fireEvent.press(screen.getByTestId('forgot.back'));
    expect(await screen.findByText('Reset your password')).toBeTruthy();
    expect(mockGoBack).not.toHaveBeenCalled();
  });
});
