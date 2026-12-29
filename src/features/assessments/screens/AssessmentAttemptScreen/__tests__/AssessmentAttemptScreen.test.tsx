import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { questApi } from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import type { Attempt } from '../../../store/assessments.slice';
import { AssessmentAttemptScreen } from '../AssessmentAttemptScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    addListener: () => () => {},
  }),
  useRoute: () => ({
    key: 'attempt',
    name: 'AssessmentAttempt',
    params: { assessmentId: '1', diagnostic: mockDiagnostic },
  }),
}));
let mockDiagnostic = false;

// Assessment 1 ("Python basics quiz") is open in the real sample; the mock
// serves the real attempt paper (one section, 10 single-choice questions).
let attemptId = 0;

const attempt = (over: Partial<Attempt> = {}): Attempt => ({
  attemptId,
  startedAt: Date.now(),
  endsAt: Date.now() + 20 * 60_000,
  index: 0,
  answers: {},
  flags: {},
  away: false,
  appSwitches: 0,
  submittedAt: null,
  timedOut: false,
  ...over,
});

const withAttempt = (a: Attempt) => ({
  preloadedState: { assessments: { attempts: { 1: a } } },
});

beforeEach(async () => {
  jest.restoreAllMocks();
  mockDiagnostic = false;
  mockNavigate.mockClear();
  mockGoBack.mockClear();
  resetQuestMock();
  attemptId = (await questApi.startAttempt(1)).attempt_id;
});

const saved = async () => (await questApi.attempt(attemptId)).answers;

describe('AssessmentAttemptScreen', () => {
  it('shows the server paper, timer and position, and autosaves the answer', async () => {
    const { store } = await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(attempt()),
    );
    expect(
      await screen.findByText('How many times does the body of this loop run?'),
    ).toBeTruthy();
    expect(screen.getByTestId('attempt.code')).toBeTruthy();
    expect(screen.getByTestId('attempt.position')).toHaveTextContent(
      'Section A: Loops and conditions · question 1 of 10',
    );
    expect(screen.getByTestId('attempt.timer')).toHaveTextContent(
      /^(20:00|19:5\d)$/,
    );
    await fireEvent.press(screen.getByTestId('attempt.option.1'));
    expect(store.getState().assessments.attempts['1'].answers).toEqual({
      0: 1,
    });
    expect(screen.getByText('1 of 10 answered')).toBeTruthy();
    await waitFor(async () => expect(await saved()).toEqual({ '1': 'b' }));
  });

  it('picks up answers saved on another device', async () => {
    await questApi.saveAnswers(attemptId, { '3': 'c' });
    const { store } = await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(attempt()),
    );
    expect(await screen.findByText('1 of 10 answered')).toBeTruthy();
    expect(store.getState().assessments.attempts['1'].answers).toEqual({
      2: 2,
    });
  });

  it('moves between questions and flags for review', async () => {
    const { store } = await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(attempt()),
    );
    await fireEvent.press(await screen.findByTestId('attempt.next'));
    expect(screen.getByTestId('attempt.position')).toHaveTextContent(
      /question 2 of 10/,
    );
    await fireEvent.press(screen.getByTestId('attempt.flag'));
    expect(store.getState().assessments.attempts['1'].flags).toEqual({
      1: true,
    });
    expect(screen.getByText('Unflag')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('attempt.palette.9'));
    expect(screen.getByTestId('attempt.finish')).toBeTruthy();
  });

  it('confirms with counts, submits every answer, then shows Submitted', async () => {
    const { store } = await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(
        attempt({
          answers: { 0: 1, 1: 2 },
          flags: { 3: true },
          appSwitches: 1,
        }),
      ),
    );
    await fireEvent.press(await screen.findByTestId('attempt.submit'));
    expect(screen.getByText('Submit your answers?')).toBeTruthy();
    expect(screen.getByText('Not answered')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('attempt.finishDialog.confirm'));
    expect(await screen.findByTestId('attempt.submitted')).toBeTruthy();
    expect(
      store.getState().assessments.attempts['1'].submittedAt,
    ).not.toBeNull();
    const server = await questApi.attempt(attemptId);
    expect(server.submitted_at).not.toBeNull();
    expect(server.answers).toEqual({ '1': 'b', '2': 'c' });
    expect(screen.getByTestId('attempt.submitted.summary')).toHaveTextContent(
      /You answered 2 of 10/,
    );
    expect(screen.getByTestId('attempt.submitted.switches')).toHaveTextContent(
      /We noted 1 tab switch\. A person reviews/,
    );
    await fireEvent.press(screen.getByTestId('attempt.submitted.completed'));
    expect(mockNavigate).toHaveBeenCalledWith(
      'Assessments',
      { tab: 'completed' },
      { pop: true },
    );
  });

  it('shows Submitted when the server already closed the attempt', async () => {
    await questApi.submitAttempt(attemptId);
    await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(attempt()),
    );
    expect(await screen.findByTestId('attempt.submitted')).toBeTruthy();
  });

  it('sends people to the web for a question type the app cannot answer', async () => {
    const paper = sample('attempt');
    Object.assign(paper, {
      attempt_id: attemptId,
      submitted_at: null,
      state: 'in_progress',
      ends_at: new Date(Date.now() + 600_000).toISOString(),
      server_time: new Date().toISOString(),
      answers: {},
    });
    paper.sections[0].questions[0].type = 'descriptive';
    jest.spyOn(questApi, 'attempt').mockResolvedValue(paper);
    const { store } = await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(attempt()),
    );
    expect(await screen.findByTestId('attempt.webOnly')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('attempt.option.1'));
    expect(store.getState().assessments.attempts['1'].answers).toEqual({});
  });

  it('welcomes you back after leaving, and Exit asks before leaving', async () => {
    const { store } = await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(attempt({ away: true })),
    );
    expect(await screen.findByTestId('attempt.welcome')).toHaveTextContent(
      /Your timer kept running/,
    );
    await fireEvent.press(screen.getByTestId('attempt.welcome.ok'));
    expect(screen.queryByTestId('attempt.welcome')).toBeNull();

    await fireEvent.press(screen.getByTestId('attempt.exit'));
    expect(screen.getByText('Leave the assessment?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('attempt.exitDialog.confirm'));
    expect(store.getState().assessments.attempts['1'].away).toBe(true);
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('submits saved answers when time is up', async () => {
    const spy = jest.spyOn(toast, 'warning');
    const { store } = await renderWithProviders(
      <AssessmentAttemptScreen />,
      withAttempt(attempt({ endsAt: Date.now() - 1000, answers: { 0: 1 } })),
    );
    expect(await screen.findByTestId('attempt.submitted')).toBeTruthy();
    await waitFor(() =>
      expect(store.getState().assessments.attempts['1'].timedOut).toBe(true),
    );
    expect(spy).toHaveBeenCalledWith(
      'Time is up. Your saved answers were submitted',
      expect.anything(),
    );
    expect((await questApi.attempt(attemptId)).submitted_at).not.toBeNull();
  });

  it('explains when the paper was never started', async () => {
    await renderWithProviders(<AssessmentAttemptScreen />);
    expect(screen.getByText("This assessment hasn't started")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('attempt.toAssessments'));
    expect(mockNavigate).toHaveBeenCalledWith('Assessments', undefined, {
      pop: true,
    });
  });

  describe('Find my level', () => {
    beforeEach(() => {
      mockDiagnostic = true;
    });

    it('one question at a time: saves, skips, goes back and finishes', async () => {
      await renderWithProviders(
        <AssessmentAttemptScreen />,
        withAttempt(attempt()),
      );
      expect(await screen.findByText('Find my level')).toBeTruthy();
      expect(screen.getByTestId('attempt.position')).toHaveTextContent(
        'Question 1 of 10',
      );
      expect(screen.getByTestId('attempt.timer')).toHaveTextContent(/left$/);
      expect(screen.queryByTestId('attempt.palette')).toBeNull();
      await fireEvent.press(screen.getByTestId('attempt.skip'));
      expect(screen.getByTestId('attempt.position')).toHaveTextContent(
        'Question 2 of 10',
      );
      await fireEvent.press(screen.getByTestId('attempt.option.1'));
      expect(screen.queryByTestId('attempt.skip')).toBeNull();
      await waitFor(async () => expect(await saved()).toEqual({ '2': 'b' }));
      await waitFor(() =>
        expect(screen.getByTestId('attempt.saveState')).toHaveTextContent(
          'Saved',
        ),
      );
      await fireEvent.press(screen.getByTestId('attempt.prev'));
      for (let i = 0; i < 9; i++)
        await fireEvent.press(screen.getByTestId('attempt.next'));
      await fireEvent.press(screen.getByTestId('attempt.finish'));
      expect(screen.getByText('Submit your answers?')).toBeTruthy();
    });

    it('says when an answer did not reach the server', async () => {
      jest
        .spyOn(questApi, 'saveAnswers')
        .mockRejectedValue(new Error('offline'));
      await renderWithProviders(
        <AssessmentAttemptScreen />,
        withAttempt(attempt()),
      );
      await fireEvent.press(await screen.findByTestId('attempt.option.0'));
      await waitFor(() =>
        expect(screen.getByTestId('attempt.saveState')).toHaveTextContent(
          'Not saved yet',
        ),
      );
    });
  });
});
