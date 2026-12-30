import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { SubmissionScreen } from '../SubmissionScreen';
import { TopicScreen } from '../TopicScreen';
import { TopicSetScreen } from '../TopicSetScreen';

const mockNavigate = jest.fn();
const mockRoute: { params: Record<string, string> } = { params: {} };
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: jest.fn(),
    canGoBack: () => false,
    isFocused: () => true,
    addListener: () => () => undefined,
  }),
  useRoute: () => mockRoute,
}));

beforeEach(() => mockNavigate.mockClear());

it('topic: its problem sets, each opening its problems', async () => {
  mockRoute.params = { topicId: '1' };
  await renderWithProviders(<TopicScreen />);
  expect(
    await screen.findByText('2 problem sets · 2 of 4 problems solved'),
  ).toBeTruthy();
  expect(screen.getByText('2 problems · 2 solved')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('topic.set.1.open'));
  expect(mockNavigate).toHaveBeenCalledWith('TopicSet', {
    topicId: '1',
    setId: '1',
  });
  await fireEvent.press(screen.getByTestId('topic.back'));
  expect(mockNavigate).toHaveBeenLastCalledWith('Main', {
    screen: 'PracticeTab',
    params: { tab: 'topics' },
  });
});

it('problem set: opens a problem and saves one', async () => {
  const saved: string[] = [];
  server.use(
    http.post('*/quest/problems/:id/bookmark', ({ params }) => {
      saved.push(String(params.id));
      return HttpResponse.json({ bookmarked: true });
    }),
  );
  mockRoute.params = { topicId: '1', setId: '1' };
  const { store } = await renderWithProviders(<TopicSetScreen />);
  expect(await screen.findByText('2 of 2 problems solved')).toBeTruthy();
  // the back link names the topic
  expect(screen.getByTestId('topicSet.back')).toHaveTextContent('Python');
  await fireEvent.press(screen.getByTestId('practice.problem.3'));
  expect(mockNavigate).toHaveBeenCalledWith('CodeLab', { problemId: '3' });
  await waitFor(() =>
    expect(store.getState().practice.status).toBe('succeeded'),
  );
  await fireEvent.press(screen.getByTestId('practice.bookmark.1'));
  await waitFor(() => expect(saved).toEqual(['1']));
});

it('submission: verdict, facts, code, and the problem in its context', async () => {
  mockRoute.params = { submissionId: '18' };
  await renderWithProviders(<SubmissionScreen />);
  expect(await screen.findByText('Submission #18')).toBeTruthy();
  expect(screen.getByTestId('submission.verdict')).toHaveTextContent(
    'Accepted',
  );
  expect(screen.getByText('assignment · attempt 1')).toBeTruthy();
  expect(screen.getByTestId('submission.code')).toHaveTextContent(/import sys/);
  expect(screen.queryByTestId('submission.compileOutput')).toBeNull();
  await fireEvent.press(screen.getByTestId('submission.openProblem'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith('CodeLab', {
      problemId: '1',
      assignmentId: '1',
    }),
  );
});

it('submission to a quest that is over: opens the problem for practice', async () => {
  server.use(
    http.get('*/quest/problems/:id', ({ request }) =>
      new URL(request.url).searchParams.get('context_type') === 'mini_quest'
        ? HttpResponse.json(
            { code: 'qst_not_found', message: 'Quest not found.' },
            { status: 404 },
          )
        : HttpResponse.json({}),
    ),
  );
  mockRoute.params = { submissionId: '16' };
  await renderWithProviders(<SubmissionScreen />);
  await fireEvent.press(await screen.findByTestId('submission.openProblem'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith('CodeLab', { problemId: '3' }),
  );
});

it('shows an error with retry when a page cannot load', async () => {
  server.use(
    http.get(
      '*/quest/topics/:id',
      () => HttpResponse.json({ code: 'x', message: 'No' }, { status: 500 }),
      { once: true },
    ),
  );
  mockRoute.params = { topicId: '1' };
  await renderWithProviders(<TopicScreen />);
  expect(await screen.findByTestId('topic.error')).toBeTruthy();
  await fireEvent.press(screen.getByText('Retry'));
  expect(await screen.findByTestId('topic.set.1')).toBeTruthy();
});
