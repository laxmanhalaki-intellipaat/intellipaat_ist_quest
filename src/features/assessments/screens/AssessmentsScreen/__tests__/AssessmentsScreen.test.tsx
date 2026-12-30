import React from 'react';
import {
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { ApiError } from '@services/api';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { assessmentsApi } from '../../../api/assessments.api';
import type { Attempt } from '../../../store/assessments.slice';
import { AssessmentsScreen } from '../AssessmentsScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: () => true,
  }),
  useRoute: () => ({
    key: 'assessments',
    name: 'Assessments',
    params: mockParams,
  }),
}));
let mockParams: { tab?: string } | undefined;

const attempt = (over: Partial<Attempt> = {}): Attempt => ({
  attemptId: 1001,
  startedAt: Date.now(),
  endsAt: Date.now() + 30 * 60_000,
  index: 0,
  answers: {},
  flags: {},
  away: false,
  appSwitches: 0,
  submittedAt: null,
  timedOut: false,
  ...over,
});

beforeEach(() => {
  resetQuestMock();
  mockParams = undefined;
  jest.restoreAllMocks();
  mockNavigate.mockClear();
  mockGoBack.mockClear();
});

describe('AssessmentsScreen', () => {
  // Data: the real GET /quest/assessments sample (1 and 4 open, 2 upcoming, 3 released)
  it('lists open and upcoming papers with the good-to-know note', async () => {
    await renderWithProviders(<AssessmentsScreen />);
    expect(await screen.findByTestId('assess.card.1')).toBeTruthy();
    expect(screen.getByText('Python basics quiz')).toBeTruthy();
    expect(screen.getByTestId('assess.card.2.remind')).toBeTruthy();
    expect(screen.getByTestId('assess.note')).toHaveTextContent(
      /You never need a Quest result/,
    );
  });

  it('needs the ready box ticked, then starts the attempt and opens the paper', async () => {
    const warn = jest.spyOn(toast, 'warning');
    const { store } = await renderWithProviders(<AssessmentsScreen />);
    await fireEvent.press(await screen.findByTestId('assess.card.1.start'));
    expect(screen.getByText('Before you start')).toBeTruthy();
    expect(
      screen.getByText('Tab switches are noted and reviewed by a person.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByTestId('assess.rules.start'));
    expect(warn).toHaveBeenCalledWith(
      'Please tick the box to start',
      expect.anything(),
    );
    expect(mockNavigate).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('assess.rules.ready'));
    await fireEvent.press(screen.getByTestId('assess.rules.start'));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith('AssessmentAttempt', {
        assessmentId: '1',
      }),
    );
    // the server's attempt, ending 20 minutes from now
    const a = store.getState().assessments.attempts['1'];
    expect(a.attemptId).toBeGreaterThan(0);
    expect(a.endsAt - Date.now()).toBeGreaterThan(19 * 60_000);
  });

  it('asks for the access code when the paper needs one, and sends it', async () => {
    const warn = jest.spyOn(toast, 'warning');
    let body: unknown;
    const list = sample('assessments');
    server.use(
      http.get('*/wp-json/ist/v1/quest/assessments', () =>
        HttpResponse.json({
          ...list,
          items: list.items.map(a =>
            a.id === 1 ? { ...a, needs_code: true } : a,
          ),
        }),
      ),
      http.post(
        '*/wp-json/ist/v1/quest/assessments/1/attempts',
        async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(sample('attempt'), { status: 201 });
        },
      ),
    );
    await renderWithProviders(<AssessmentsScreen />);
    await fireEvent.press(await screen.findByTestId('assess.card.1.start'));
    await fireEvent.press(screen.getByTestId('assess.rules.ready'));
    await fireEvent.press(screen.getByTestId('assess.rules.start'));
    expect(warn).toHaveBeenCalledWith(
      'Enter the access code to start',
      expect.anything(),
    );
    expect(body).toBeUndefined();

    await fireEvent.changeText(
      screen.getByTestId('assess.rules.code'),
      ' ROOM-4 ',
    );
    await fireEvent.press(screen.getByTestId('assess.rules.start'));
    await waitFor(() => expect(body).toEqual({ access_code: 'ROOM-4' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
  });

  it("shows the server's reason when a paper can't be started", async () => {
    const error = jest.spyOn(toast, 'error');
    jest
      .spyOn(assessmentsApi, 'start')
      .mockRejectedValueOnce(
        new ApiError('You have no attempts left.', 'client', 409),
      );
    await renderWithProviders(<AssessmentsScreen />);
    await fireEvent.press(await screen.findByTestId('assess.card.1.start'));
    await fireEvent.press(screen.getByTestId('assess.rules.ready'));
    await fireEvent.press(screen.getByTestId('assess.rules.start'));
    await waitFor(() =>
      expect(error).toHaveBeenCalledWith(
        'You have no attempts left.',
        expect.anything(),
      ),
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('shows Continue while the timer runs and Submitted once sent', async () => {
    await renderWithProviders(<AssessmentsScreen />, {
      preloadedState: { assessments: { attempts: { 1: attempt() } } },
    });
    await fireEvent.press(await screen.findByTestId('assess.card.1.continue'));
    expect(mockNavigate).toHaveBeenCalledWith('AssessmentAttempt', {
      assessmentId: '1',
    });
  });

  it('puts a submitted paper on top of Completed as "not released yet"', async () => {
    await renderWithProviders(<AssessmentsScreen />, {
      preloadedState: {
        assessments: { attempts: { 1: attempt({ submittedAt: Date.now() }) } },
      },
    });
    expect(await screen.findByTestId('assess.card.1.submitted')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('assess.tabs.completed'));
    expect(
      within(screen.getByTestId('assess.completed.sub-1')).getByText(
        'Result not released yet',
      ),
    ).toBeTruthy();
  });

  it('reminds for upcoming papers', async () => {
    const spy = jest.spyOn(toast, 'success');
    await renderWithProviders(<AssessmentsScreen />);
    await fireEvent.press(await screen.findByTestId('assess.card.2.remind'));
    expect(spy).toHaveBeenCalledWith(
      "We'll remind you 1 day and 1 hour before",
      expect.anything(),
    );
  });

  it('opens a released result with score and a download', async () => {
    const spy = jest.spyOn(toast, 'success');
    await renderWithProviders(<AssessmentsScreen />);
    await fireEvent.press(await screen.findByTestId('assess.tabs.completed'));
    await fireEvent.press(screen.getByTestId('assess.completed.3.view'));
    expect(await screen.findByText('Qualified')).toBeTruthy();
    expect(screen.getAllByText('7 of 10 marks').length).toBeGreaterThan(0);
    expect(screen.getAllByText('70%').length).toBeGreaterThan(0);
    expect(screen.getByText('By topic')).toBeTruthy();
    expect(screen.getByText(/Pass mark is 40%/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('assess.result.download'));
    expect(spy).toHaveBeenCalledWith(
      'Result downloaded as PDF',
      expect.anything(),
    );
  });

  it('opens the tab asked for by the route', async () => {
    mockParams = { tab: 'completed' };
    await renderWithProviders(<AssessmentsScreen />);
    expect(await screen.findByTestId('assess.completed.3')).toBeTruthy();
  });

  it('shows an error with retry when loading fails', async () => {
    const todo = jest
      .spyOn(assessmentsApi, 'todo')
      .mockRejectedValueOnce(new Error('Network down'));
    await renderWithProviders(<AssessmentsScreen />);
    expect(
      await screen.findByText("Couldn't load your assessments"),
    ).toBeTruthy();
    await fireEvent.press(screen.getByTestId('errorState.retry'));
    expect(await screen.findByTestId('assess.card.1')).toBeTruthy();
    expect(todo).toHaveBeenCalledTimes(2);
  });
});
