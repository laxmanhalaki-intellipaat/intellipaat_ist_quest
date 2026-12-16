import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { DEMO_PASSWORD, DEMO_USERNAME } from '../../../__mocks__/auth.fixtures';
import { SignInScreen } from '../SignInScreen';

describe('SignInScreen', () => {
  it('shows both field errors when empty and does not sign in', async () => {
    const { store } = await renderWithProviders(<SignInScreen />);
    await fireEvent.press(screen.getByTestId('signin.submit'));
    expect(
      await screen.findByText('Enter your LMS username or email'),
    ).toBeTruthy();
    expect(screen.getByText('Enter your password')).toBeTruthy();
    expect(store.getState().auth.isLoggedIn).toBe(false);
  });

  it('shows a wrong password inline', async () => {
    await renderWithProviders(<SignInScreen />);
    await fireEvent.changeText(
      screen.getByTestId('signin.username'),
      DEMO_USERNAME,
    );
    await fireEvent.changeText(screen.getByTestId('signin.password'), 'wrong');
    await fireEvent.press(screen.getByTestId('signin.submit'));
    expect(await screen.findByTestId('signin.error')).toBeTruthy();
    expect(screen.getByText('Wrong username/email or password.')).toBeTruthy();
  });

  it('signs in with the LMS username and password', async () => {
    const { store } = await renderWithProviders(<SignInScreen />);
    await fireEvent.changeText(
      screen.getByTestId('signin.username'),
      DEMO_USERNAME,
    );
    await fireEvent.changeText(
      screen.getByTestId('signin.password'),
      DEMO_PASSWORD,
    );
    await fireEvent.press(screen.getByTestId('signin.submit'));
    await waitFor(() => expect(store.getState().auth.isLoggedIn).toBe(true));
  });
});
