import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { lpApi } from '@services/api/quest';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { LearnXpScreen } from '../LearnXpScreen';

const mockNavigate = jest.fn();
let mockParams: Record<string, string> | undefined;
const mockNav = {
  navigate: mockNavigate,
  goBack: jest.fn(),
  canGoBack: () => true,
};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => mockNav,
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  resetQuestMock();
  jest.restoreAllMocks();
  mockNavigate.mockClear();
  mockParams = undefined;
});

// Data: the real /lp/dashboard, leaderboard and XP ledger samples
describe('LearnXpScreen', () => {
  it('shows the rank and the badges', async () => {
    await renderWithProviders(<LearnXpScreen />);
    expect(await screen.findByTestId('learnXp.rank')).toHaveTextContent(
      "You're #2 of 3 this semester · top 67%",
    );
    expect(screen.getByTestId('learnXp.badge.Century Club')).toBeTruthy();
    expect(
      screen.getByTestId('learnXp.nextBadge.Week Warrior'),
    ).toHaveTextContent(/3 of 7 streak days/);
  });

  it('opens on the XP history when asked', async () => {
    mockParams = { tab: 'xp' };
    await renderWithProviders(<LearnXpScreen />);
    expect(await screen.findByText('113 XP in total')).toBeTruthy();
  });

  it('switches the leaderboard to this week and pages weeks', async () => {
    const weekly = jest.spyOn(lpApi, 'weekly');
    await renderWithProviders(<LearnXpScreen />);
    expect(await screen.findByTestId('lpBoard.summary')).toHaveTextContent(
      '#2 of 3 · 223 XP to #1',
    );
    expect(screen.getByTestId('lpBoard.me')).toHaveTextContent(
      /Test Student \(you\)/,
    );
    await fireEvent.press(screen.getByTestId('lpBoard.mode.weekly'));
    expect(await screen.findByText('14 Dec – 20 Dec')).toBeTruthy();
    expect(screen.getByTestId('lpBoard.summary')).toHaveTextContent(
      '#1 of 3 · 8 XP ahead of #2',
    );
    expect(weekly).toHaveBeenLastCalledWith(0);
    await fireEvent.press(screen.getByTestId('lpBoard.prev'));
    expect(weekly).toHaveBeenLastCalledWith(-1);
  });

  it('shows the XP history', async () => {
    await renderWithProviders(<LearnXpScreen />);
    await fireEvent.press(await screen.findByTestId('learnXp.tabs.xp'));
    expect(await screen.findByTestId('lpLedger.entry.0')).toHaveTextContent(
      /Quiz: Python Basics.*Exercise completed · 14 Dec · 11:35 AM.*\+48 XP/,
    );
    expect(screen.getByText('113 XP in total')).toBeTruthy();
  });
});
