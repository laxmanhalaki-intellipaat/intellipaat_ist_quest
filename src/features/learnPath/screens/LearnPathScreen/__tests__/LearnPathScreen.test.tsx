import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { lpApi } from '@services/api/quest';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { LearnPathScreen } from '../LearnPathScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: () => true,
  }),
  useRoute: () => ({ params: undefined }),
}));

beforeEach(() => {
  resetQuestMock();
  jest.restoreAllMocks();
  mockNavigate.mockClear();
  mockGoBack.mockClear();
});

// Data: the real /lp/dashboard, /lp/journey, /lp/paths and leaderboard samples
describe('LearnPathScreen', () => {
  it('shows Learn XP, the next exercise and the current subject', async () => {
    await renderWithProviders(<LearnPathScreen />);
    expect(await screen.findByText('Year 1 Programming Path')).toBeTruthy();
    expect(screen.getByTestId('learnPath.level')).toHaveTextContent(
      'Level 2 · Explorer',
    );
    expect(screen.getByText('13 / 150 XP to level 3')).toBeTruthy();
    expect(screen.getByTestId('learnPath.stat.total')).toHaveTextContent(/113/);
    expect(screen.getByTestId('learnPath.stat.week')).toHaveTextContent(
      /48 XP/,
    );
    expect(screen.getByTestId('learnPath.stat.streak')).toHaveTextContent(
      /3 days.*best 3/,
    );
    expect(screen.getByTestId('learnPath.next')).toHaveTextContent(
      /Think Python: Chapters 1 and 2.*~30 min · \+20 XP/,
    );
    expect(screen.getByTestId('learnPath.diff.beginner')).toHaveTextContent(
      'Getting started3 / 4',
    );
    expect(
      screen.getByTestId('learnPath.nextBadge.Week Warrior'),
    ).toHaveTextContent(/3 of 7 streak days/);
    expect(screen.getByTestId('learnPath.badge.Century Club')).toBeTruthy();
    expect(screen.getByTestId('learnPath.rank')).toHaveTextContent(
      "You're #2 of 3 this semester · top 67%",
    );
    // a single path: no picker
    expect(screen.queryByTestId('learnPath.paths')).toBeNull();

    await fireEvent.press(screen.getByTestId('learnPath.continue'));
    expect(mockNavigate).toHaveBeenCalledWith('LearnExercise', {
      exerciseId: '4',
      pathId: 1,
    });
  });

  it('lists the subjects in order; locked ones show why', async () => {
    await renderWithProviders(<LearnPathScreen />);
    expect(
      await screen.findByTestId('learnPath.subject.2.lock'),
    ).toHaveTextContent('Complete "Python Foundations" first');
    expect(screen.getByTestId('learnPath.subject.1')).toHaveTextContent(
      /3 of 6 done · 50%/,
    );
    await fireEvent.press(screen.getByTestId('learnPath.subject.2'));
    expect(mockNavigate).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('learnPath.subject.1'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'LearnTab',
      params: {
        screen: 'LearnSubject',
        params: { subjectId: '1', pathId: 1 },
      },
    });
  });

  it('switches the leaderboard to this week and pages weeks', async () => {
    const weekly = jest.spyOn(lpApi, 'weekly');
    await renderWithProviders(<LearnPathScreen />);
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
    await renderWithProviders(<LearnPathScreen />);
    await fireEvent.press(await screen.findByTestId('learnPath.tabs.xp'));
    expect(await screen.findByTestId('lpLedger.entry.0')).toHaveTextContent(
      /Quiz: Python Basics.*Exercise completed · 14 Dec · 11:35 AM.*\+48 XP/,
    );
    expect(screen.getByText('113 XP in total')).toBeTruthy();
  });
});
