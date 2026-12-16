import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { secureStorage } from '@services/storage/secureStorage';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import {
  DEMO_PASSWORD,
  resetAuthFixtures,
} from '../../../__mocks__/auth.fixtures';
import { ChangePasswordScreen } from '../ChangePasswordScreen';

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: mockGoBack }),
}));

beforeEach(() => {
  resetAuthFixtures();
  mockGoBack.mockClear();
});

async function fill(current: string, next: string, confirm = next) {
  await fireEvent.changeText(
    screen.getByTestId('changePassword.current'),
    current,
  );
  await fireEvent.changeText(screen.getByTestId('changePassword.new'), next);
  await fireEvent.changeText(
    screen.getByTestId('changePassword.confirm'),
    confirm,
  );
  await fireEvent.press(screen.getByTestId('changePassword.submit'));
}

describe('ChangePasswordScreen', () => {
  it('checks the fields before sending', async () => {
    await renderWithProviders(<ChangePasswordScreen />);
    await fill('', 'abcdefgh', 'abcdefgx');
    expect(
      await screen.findByText('Enter your current password'),
    ).toBeTruthy();
    expect(screen.getByText('Add at least one number')).toBeTruthy();
    expect(screen.getByText("The passwords don't match")).toBeTruthy();
  });

  it('shows a wrong current password on its field', async () => {
    await renderWithProviders(<ChangePasswordScreen />);
    await fill('nope-1234', 'NewPass123');
    expect(
      await screen.findByText('Your current password is wrong.'),
    ).toBeTruthy();
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('changes the password, keeps this device signed in with the new tokens', async () => {
    const success = jest.spyOn(toast, 'success');
    await renderWithProviders(<ChangePasswordScreen />);
    await fill(DEMO_PASSWORD, 'NewPass123');
    await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
    expect(success).toHaveBeenCalledWith(
      'Password changed. Other devices are signed out.',
    );
    expect((await secureStorage.getTokens())?.accessToken).toBe(
      'changed-token',
    );
  });
});
