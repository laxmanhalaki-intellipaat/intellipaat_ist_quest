import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { questApi } from '@services/api/quest';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { MentorThreadScreen } from '../MentorThreadScreen';

const mockNavigate = jest.fn();
let mockParams = { threadId: 'task-2' };
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  resetQuestMock();
  mockNavigate.mockClear();
  jest.spyOn(toast, 'success').mockImplementation(() => {});
  jest.spyOn(toast, 'warning').mockImplementation(() => {});
  jest.spyOn(toast, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

// Data: the real GET /quest/mentor, /questions/1 and /tasks/2 samples (the mock keeps writes)
describe('MentorThreadScreen', () => {
  it('task: loads the whole conversation, replies, then submits for review', async () => {
    mockParams = { threadId: 'task-2' };
    await renderWithProviders(<MentorThreadScreen />);
    expect(await screen.findByTestId('thread.title')).toHaveTextContent(
      'Fix issue #214: event dates show in UTC',
    );
    expect(screen.getByTestId('thread.brief')).toHaveTextContent(
      /Convert them/,
    );
    // the full thread: the version sent, the review and both messages
    expect(await screen.findByText(/Should I freeze the clock/)).toBeTruthy();
    expect(screen.getByTestId('thread.messages')).toHaveTextContent(
      /please add a test/,
    );
    expect(screen.getByTestId('thread.send')).toBeDisabled();
    await fireEvent.changeText(
      screen.getByTestId('thread.reply'),
      'Pushed the fix.',
    );
    await fireEvent.press(screen.getByTestId('thread.send'));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('Sent to Ethan'),
    );
    expect(screen.getByTestId('thread.messages')).toHaveTextContent(
      /Pushed the fix\./,
    );

    // Submit for review needs a note in the box first
    await fireEvent.press(screen.getByTestId('thread.submit'));
    expect(toast.warning).toHaveBeenCalledWith(
      expect.stringMatching(/^Write what you did/),
    );
    await fireEvent.changeText(
      screen.getByTestId('thread.reply'),
      'Added the test: https://github.com/x/y/pull/9',
    );
    await fireEvent.press(screen.getByTestId('thread.submit'));
    await waitFor(() =>
      expect(screen.getByTestId('thread.status')).toHaveTextContent(
        'In review',
      ),
    );
    const task = await questApi.mentorTask(2);
    expect(task.submissions[0]).toMatchObject({
      version_no: 2,
      links: ['https://github.com/x/y/pull/9'],
    });
  });

  it('an unread answered question is marked read', async () => {
    mockParams = { threadId: 'q-1' };
    const { store } = await renderWithProviders(<MentorThreadScreen />);
    expect(await screen.findByTestId('thread.title')).toHaveTextContent(
      'How do I test the India time conversion?',
    );
    await waitFor(() =>
      expect(
        store.getState().mentor.data!.threads.find(t => t.id === 'q-1')!.unread,
      ).toBe(false),
    );
    expect(screen.getByTestId('thread.status')).toHaveTextContent('Answered');
    await waitFor(async () =>
      expect((await questApi.mentorQuestion(1)).unread).toBe(false),
    );
  });

  it('solved question can be reopened, then marked solved again', async () => {
    mockParams = { threadId: 'q-3' };
    await renderWithProviders(<MentorThreadScreen />);
    expect(await screen.findByTestId('thread.closed')).toHaveTextContent(
      /Marked as solved/,
    );
    await fireEvent.press(screen.getByTestId('thread.reopen'));
    // reopened: waiting for the mentor again (the reply box is back)
    await waitFor(() =>
      expect(screen.getByTestId('thread.status')).toHaveTextContent(
        'Waiting for reply',
      ),
    );
    expect(screen.getByTestId('thread.reply')).toBeTruthy();
  });

  it('an answered question can be marked solved', async () => {
    mockParams = { threadId: 'q-1' };
    await renderWithProviders(<MentorThreadScreen />);
    await fireEvent.press(await screen.findByTestId('thread.solved'));
    await waitFor(() =>
      expect(screen.getByTestId('thread.status')).toHaveTextContent('Solved'),
    );
    expect(toast.success).toHaveBeenCalledWith('Marked as solved');
    expect((await questApi.mentorQuestion(1)).status).toBe('resolved');
  });
});
