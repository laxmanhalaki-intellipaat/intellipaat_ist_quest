import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { TodayScreen } from '../TodayScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
}));

beforeEach(() => {
  resetQuestMock();
  mockNavigate.mockClear();
});

// Samples: Monday 14 Dec 2026, 3:55 PM IST; Daily Warm-up open (0 of 2),
// Week 1 assignment due Fri (1 of 3), a mentor reply waiting.
describe('TodayScreen', () => {
  it('builds the plan, streak, skills, coming up and mentor note from /quest/home', async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText('Welcome Test 👋')).toBeTruthy();
    expect(screen.getByTestId('today.plan.summary')).toHaveTextContent(
      '0 of 3 done',
    );
    expect(screen.getByTestId('today.streak.days')).toHaveTextContent('4 days');
    // the real GET /lp/paths and /lp/dashboard samples
    expect(screen.getByTestId('today.skill.1')).toHaveTextContent(
      /Year 1 Programming Path.*0 of 3 levels done.*Now: Python Foundations \(3 of 6 exercises\)/,
    );
    expect(screen.getByText('December Long Challenge')).toBeTruthy();
    expect(screen.getByTestId('today.mentorNote')).toBeTruthy();
  });

  it('asks for a problem only while today does not count yet', async () => {
    const { unmount } = await renderWithProviders(<TodayScreen />);
    expect(await screen.findByTestId('today.streak.help')).toHaveTextContent(
      'Solve 1 problem before 11:59 PM to make it 5.',
    );
    await unmount();

    const home = sample('home');
    server.use(
      http.get('*/quest/home', () =>
        HttpResponse.json({
          ...home,
          streak: { ...home.streak, qualified_today: true },
        }),
      ),
    );
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByTestId('today.streak.help')).toHaveTextContent(
      'Today already counts. Nice work.',
    );
  });

  it('ticking a step updates the summary', async () => {
    const { store } = await renderWithProviders(<TodayScreen />);
    await screen.findByTestId('today.plan');
    await fireEvent.press(screen.getByTestId('today.plan.tick.0'));
    expect(screen.getByTestId('today.plan.summary')).toHaveTextContent(
      '1 of 3 done',
    );
    await waitFor(() =>
      expect(store.getState().today.data?.plan[0].done).toBe(true),
    );
  });

  it('opens the quest and assignment overviews and the live contest room', async () => {
    await renderWithProviders(<TodayScreen />);
    await fireEvent.press(await screen.findByTestId('today.plan.action.1'));
    expect(mockNavigate).toHaveBeenCalledWith('Quest', { questId: '4' });
    // "Open problems" on the assignment step
    await fireEvent.press(screen.getByTestId('today.plan.action.2'));
    expect(mockNavigate).toHaveBeenCalledWith('Assignment', {
      assignmentId: '1',
    });
    await fireEvent.press(
      screen.getByTestId('today.comingUp.contest-2.action'),
    );
    expect(mockNavigate).toHaveBeenCalledWith('ContestRoom', {
      contestId: '2',
    });
  });

  it('opens the same Practice tabs as the web', async () => {
    await renderWithProviders(<TodayScreen />);
    await fireEvent.press(await screen.findByTestId('today.findProblem'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'PracticeTab',
      params: { tab: 'all' },
    });
    // "Keep your streak going" → Start
    await fireEvent.press(screen.getByTestId('today.plan.action.0'));
    expect(mockNavigate).toHaveBeenLastCalledWith('Main', {
      screen: 'PracticeTab',
      params: { tab: 'for' },
    });
  });

  it('marks the mentor note as read', async () => {
    await renderWithProviders(<TodayScreen />);
    await fireEvent.press(
      await screen.findByTestId('today.mentorNote.markRead'),
    );
    expect(await screen.findByTestId('today.mentorNote.read')).toBeTruthy();
  });

  it('shows an error with retry when /quest/home fails', async () => {
    server.use(
      http.get('*/quest/home', () =>
        HttpResponse.json(
          { code: 'x', message: 'down', data: { status: 500 } },
          { status: 500 },
        ),
      ),
    );
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByTestId('today.error')).toBeTruthy();
  });
});
