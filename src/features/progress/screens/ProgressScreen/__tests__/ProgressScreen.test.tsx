import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { lpApi } from '@services/api/quest';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { progressApi } from '../../../api/progress.api';
import { ProgressScreen } from '../ProgressScreen';

const mockNavigate = jest.fn();
let mockParams: { tab?: string } | undefined;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({
    key: 'progress',
    name: 'ProgressTab',
    params: mockParams,
  }),
}));

beforeEach(() => {
  jest.restoreAllMocks();
  mockNavigate.mockClear();
  mockParams = undefined;
});

describe('ProgressScreen', () => {
  // Data: the real Quest samples (streak 4, 5 solved, Weekly Contest #1)
  it('shows stats, activity and verified achievements on Overview', async () => {
    await renderWithProviders(<ProgressScreen />);
    expect(await screen.findByTestId('progress.stat.streak')).toHaveTextContent(
      /4 days/,
    );
    // ist-core /rewards/me: 105 XP, 2 badges of the 4 in the catalogue
    expect(screen.getByTestId('progress.stat.xp')).toHaveTextContent(/105/);
    expect(screen.getByTestId('progress.stat.badges')).toHaveTextContent(
      /2 of 4/,
    );
    expect(screen.getByTestId('progress.heatmap')).toBeTruthy();
    // ist-core /passport/me/achievements?status=verified (the pending claim is left out)
    expect(screen.getByText('C Programming: level 2')).toBeTruthy();
    expect(screen.getByText('Intellipaat · verified 19 Nov 2026')).toBeTruthy();
    expect(
      screen.getByText('Darker squares mean more problems solved that day.'),
    ).toBeTruthy();
  });

  it('shows Learn skills, contributions and contests on the Passport tab', async () => {
    await renderWithProviders(<ProgressScreen />);
    await fireEvent.press(await screen.findByTestId('progress.tabs.passport'));
    // the real GET /lp/paths sample
    expect(screen.getByTestId('progress.skill.1')).toHaveTextContent(
      /Year 1 Programming Path.*In progress.*0 of 3.*levels done/,
    );
    expect(screen.getByText('2nd of 4 · final')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('progress.passportCard.open'));
    expect(mockNavigate).toHaveBeenCalledWith('Passport');
  });

  it('still opens when the Learn skills fail', async () => {
    jest.spyOn(lpApi, 'paths').mockRejectedValue(new Error('offline'));
    await renderWithProviders(<ProgressScreen />);
    await fireEvent.press(await screen.findByTestId('progress.tabs.passport'));
    expect(screen.getByTestId('progress.skills.error')).toBeTruthy();
    expect(screen.getByTestId('progress.contributions')).toBeTruthy();
  });

  it('opens a Passport achievement from Overview and the Passport tab', async () => {
    await renderWithProviders(<ProgressScreen />);
    await fireEvent.press(await screen.findByTestId('progress.achievement.2'));
    expect(mockNavigate).toHaveBeenCalledWith('PassportAchievement', {
      achievementId: '2',
    });
    await fireEvent.press(screen.getByTestId('progress.tabs.passport'));
    await fireEvent.press(screen.getByTestId('progress.contribution.a3'));
    expect(mockNavigate).toHaveBeenCalledWith('PassportAchievement', {
      achievementId: '3',
    });
  });

  it('opens the Passport from the heading', async () => {
    await renderWithProviders(<ProgressScreen />);
    await fireEvent.press(await screen.findByTestId('progress.openPassport'));
    expect(mockNavigate).toHaveBeenCalledWith('Passport');
  });

  it('shows earned and locked badges', async () => {
    mockParams = { tab: 'badges' };
    await renderWithProviders(<ProgressScreen />);
    // Century Club (earned), Seven-Day Streak (locked)
    expect(await screen.findByTestId('progress.badge.2')).toHaveTextContent(
      /contests\.Earned$/,
    );
    expect(screen.getByTestId('progress.badge.3')).toHaveTextContent(
      /seven days in a row\.$/,
    );
  });

  it('shows the server boards, hides your name and sends an alias', async () => {
    const spy = jest.spyOn(toast, 'neutral');
    const { store } = await renderWithProviders(<ProgressScreen />, {
      preloadedState: {},
    });
    await fireEvent.press(await screen.findByTestId('progress.tabs.board'));
    expect(await screen.findByTestId('progress.board.me')).toHaveTextContent(
      /Test Student \(you\)/,
    );
    expect(screen.getByTestId('progress.board.row.1')).toHaveTextContent(
      /Asha Pune/,
    );

    await fireEvent.press(await screen.findByTestId('progress.board.hide'));
    expect(
      await screen.findByText('Hide my name from other students'),
    ).toBeTruthy();
    await screen.findByTestId('progress.board.me');
    expect(store.getState().progress.privacy?.optOut).toBe(true);
    expect(spy).toHaveBeenCalledWith(
      'Others now see you as “Anonymous student”. You still see your own rank',
      expect.anything(),
    );

    await fireEvent.press(screen.getByTestId('progress.board.alias'));
    await fireEvent.changeText(
      screen.getByTestId('progress.board.aliasInput'),
      'x',
    );
    expect(
      screen.getByText('Use 3–40 letters, digits, spaces, . _ -'),
    ).toBeTruthy();
    await fireEvent.changeText(
      screen.getByTestId('progress.board.aliasInput'),
      'quiet_comet',
    );
    await fireEvent.press(screen.getByTestId('progress.board.aliasSave'));
    expect(
      await screen.findByText(/“quiet_comet” is waiting for staff approval/),
    ).toBeTruthy();

    // Pune campus this week: nobody ranked yet
    await fireEvent.press(screen.getByTestId('progress.board.scope.2'));
    expect(await screen.findByTestId('progress.board.empty')).toBeTruthy();
  });

  it('opens the tab asked for by the route: XP history', async () => {
    mockParams = { tab: 'xp' };
    await renderWithProviders(<ProgressScreen />);
    // the same 8 entries as the web, newest first
    expect(await screen.findByTestId('progress.xp.entry.29')).toHaveTextContent(
      /Daily Mini Quest completed \(v1\).*13 Dec 2026, 10:00 am · Award.*\+15 XP/,
    );
    expect(screen.getByTestId('progress.xp.entry.3')).toHaveTextContent(
      /Practice problem solved \(v1\)/,
    );
    expect(screen.getByTestId('progress.xp.summary')).toHaveTextContent(
      /105.*Total.*0.*This week.*70.*This month/,
    );
    expect(screen.getByTestId('progress.xp.rewards')).toHaveTextContent(
      /No prizes yet/,
    );
  });

  it('lists appeals with the staff decision', async () => {
    mockParams = { tab: 'appeals' };
    await renderWithProviders(<ProgressScreen />);
    expect(await screen.findByTestId('progress.appeal.1')).toHaveTextContent(
      /Contest: November Warm-up · Score.*Sent 24 Nov · decided 25 Nov.*Not accepted/,
    );
    expect(screen.getByTestId('progress.appeal.1.note')).toHaveTextContent(
      /judge log/,
    );
  });

  it('shows an empty state when there are no appeals', async () => {
    jest.spyOn(progressApi, 'appeals').mockResolvedValueOnce([]);
    mockParams = { tab: 'appeals' };
    await renderWithProviders(<ProgressScreen />);
    expect(await screen.findByTestId('progress.appeals.empty')).toBeTruthy();
  });

  it('shows an error with retry when the overview fails', async () => {
    const spy = jest
      .spyOn(progressApi, 'overview')
      .mockRejectedValueOnce(new Error('Network down'));
    await renderWithProviders(<ProgressScreen />);
    expect(await screen.findByText("Couldn't load your progress")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('errorState.retry'));
    expect(await screen.findByTestId('progress.overview')).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
