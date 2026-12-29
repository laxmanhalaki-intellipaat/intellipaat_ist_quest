import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { ContestRoomScreen } from '../ContestRoomScreen';

const mockNavigate = jest.fn();
let mockContestId = '1';
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: { contestId: mockContestId } }),
}));

beforeEach(() => {
  mockNavigate.mockClear();
  mockContestId = '1';
});

/** Weekly Contest #1 while running: 30 min left, scoreboard frozen. */
function runningContest() {
  const c = sample('contest');
  server.use(
    http.get('*/quest/contests/1', () =>
      HttpResponse.json({
        ...c,
        phase: 'frozen',
        server_time: '2026-12-07T14:30:00+00:00',
        freeze_at: '2026-12-07T14:30:00+00:00',
      }),
    ),
    http.get('*/quest/contests/1/scoreboard', () =>
      HttpResponse.json({ ...sample('scoreboard'), frozen: true }),
    ),
  );
}

describe('ContestRoomScreen', () => {
  it('shows the clock, problems, and you in the frozen standings', async () => {
    runningContest();
    await renderWithProviders(<ContestRoomScreen />);
    expect(await screen.findByTestId('room.clock')).toHaveTextContent(
      '0:30:00',
      { exact: false },
    );
    expect(screen.getByTestId('room.team')).toHaveTextContent('Solo', {
      exact: false,
    });
    expect(screen.getByTestId('room.problem.A')).toHaveTextContent(
      'Solved at 18 min · 1 wrong try',
      { exact: false },
    );
    await fireEvent.press(screen.getByText('Standings'));
    expect(screen.getByText(/^Frozen at \d+ min left/)).toBeTruthy();
    expect(screen.getByText('Test Student (you)')).toBeTruthy();
  });

  it('opens a problem in Code Lab in contest mode', async () => {
    runningContest();
    await renderWithProviders(<ContestRoomScreen />);
    await fireEvent.press(await screen.findByTestId('room.problem.A'));
    expect(mockNavigate).toHaveBeenCalledWith('CodeLab', {
      problemId: '9',
      mode: 'contest',
      contestId: '1',
    });
  });

  it('shows every team in the standings', async () => {
    await renderWithProviders(<ContestRoomScreen />);
    await screen.findByTestId('room.clock');
    await fireEvent.press(screen.getByText('Standings'));
    expect(screen.getByTestId('room.standings.table')).toBeTruthy();
    expect(screen.getByTestId('room.standings.table.row.4')).toBeTruthy();
  });

  it('before the start the scoreboard (409 qst_not_started) is empty, not an error', async () => {
    mockContestId = '3';
    await renderWithProviders(<ContestRoomScreen />);
    await screen.findByTestId('room.clock');
    expect(screen.queryByTestId('room.error')).toBeNull();
    await fireEvent.press(screen.getByText('Standings'));
    expect(screen.getByTestId('room.standings.empty')).toBeTruthy();
  });
});
