import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { selectUnreadNotifications } from '../../../store/notifications.slice';
import { NotificationsScreen } from '../NotificationsScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
}));

beforeEach(() => mockNavigate.mockClear());

// Data: the real GET /notifications sample (3 unread: 18, 17, 16)
describe('NotificationsScreen', () => {
  it('lists notifications with unread dots', async () => {
    const { store } = await renderWithProviders(<NotificationsScreen />);
    expect(
      await screen.findByTestId('notifications.item.18'),
    ).toHaveTextContent(/ICPC 2027 campus selection/);
    expect(screen.getByTestId('notifications.item.18.unread')).toBeTruthy();
    expect(screen.queryByTestId('notifications.item.11.unread')).toBeNull();
    expect(selectUnreadNotifications(store.getState())).toBe(3);
  });

  it('opening one marks it read and opens the screen of its web link', async () => {
    await renderWithProviders(<NotificationsScreen />);
    await fireEvent.press(await screen.findByTestId('notifications.item.18'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'CompeteTab',
      params: { screen: 'Programs' },
    });
    expect(screen.queryByTestId('notifications.item.18.unread')).toBeNull();
    await fireEvent.press(screen.getByTestId('notifications.item.17'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'ProgressTab',
      params: { tab: 'xp' },
    });
    await fireEvent.press(screen.getByTestId('notifications.item.5'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'PracticeTab',
      params: { tab: 'quests' },
    });
    await fireEvent.press(screen.getByTestId('notifications.item.16'));
    expect(mockNavigate).toHaveBeenCalledWith('PassportAchievement', {
      achievementId: '4',
    });
  });

  it('mark all read clears every dot and hides the button', async () => {
    const { store } = await renderWithProviders(<NotificationsScreen />);
    await fireEvent.press(await screen.findByTestId('notifications.markAll'));
    expect(selectUnreadNotifications(store.getState())).toBe(0);
    expect(screen.queryByTestId('notifications.markAll')).toBeNull();
  });
});
