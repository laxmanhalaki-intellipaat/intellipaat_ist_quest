import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { resetQuestMock } from '@services/api/quest/questMock';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { MentorScreen } from '../MentorScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
}));

beforeEach(() => {
  resetQuestMock();
  mockNavigate.mockClear();
  jest.spyOn(toast, 'success').mockImplementation(() => {});
  jest.spyOn(toast, 'warning').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('MentorScreen', () => {
  // Data: the real GET /quest/mentor sample
  it('shows the mentor head and task threads', async () => {
    await renderWithProviders(<MentorScreen />);
    expect(await screen.findByTestId('mentor.card')).toHaveTextContent(
      /Ethan External Mentor/,
    );
    expect(screen.getByTestId('mentor.tabs.tasks')).toHaveTextContent(/Tasks/);
    // task 2's thread has an unread reply from the mentor
    expect(screen.getByTestId('mentor.thread.task-2.unread')).toBeTruthy();
    expect(screen.getByTestId('mentor.thread.task-4.status')).toHaveTextContent(
      'To do',
    );
    expect(screen.queryByTestId('mentor.thread.q-1')).toBeNull();
  });

  it('switches to questions and opens a thread', async () => {
    await renderWithProviders(<MentorScreen />);
    await fireEvent.press(await screen.findByTestId('mentor.tabs.questions'));
    expect(screen.getByTestId('mentor.thread.q-2.status')).toHaveTextContent(
      'Waiting for reply',
    );
    expect(screen.getByTestId('mentor.thread.q-1.unread')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('mentor.thread.q-2'));
    expect(mockNavigate).toHaveBeenCalledWith('MentorThread', {
      threadId: 'q-2',
    });
  });

  it('asks a question: too short is refused, then sent', async () => {
    const { store } = await renderWithProviders(<MentorScreen />);
    await fireEvent.press(await screen.findByTestId('mentor.ask'));
    await fireEvent.changeText(
      screen.getByTestId('mentor.compose.text'),
      'Help?',
    );
    await fireEvent.press(screen.getByTestId('mentor.compose.send'));
    expect(toast.warning).toHaveBeenCalledWith(
      'Add a little more detail so Ethan can help',
    );
    await fireEvent.changeText(
      screen.getByTestId('mentor.compose.text'),
      'How do I pick between a list and a set?',
    );
    await fireEvent.press(screen.getByTestId('mentor.compose.send'));
    expect(await screen.findByTestId('mentor.compose.sent')).toHaveTextContent(
      /Sent to Ethan/,
    );
    const first = store
      .getState()
      .mentor.data!.threads.find(t => t.type === 'question')!;
    expect(first).toMatchObject({
      title: 'How do I pick between a list and a set?',
      status: 'waiting',
    });
    await fireEvent.press(screen.getByTestId('mentor.compose.view'));
    expect(mockNavigate).toHaveBeenCalledWith('MentorThread', {
      threadId: first.id,
    });
  });

  it('asks about a task: the message goes to that task', async () => {
    const { store } = await renderWithProviders(<MentorScreen />);
    await fireEvent.press(await screen.findByTestId('mentor.ask'));
    await fireEvent.press(screen.getByTestId('mentor.compose.about.task'));
    const tasks = store
      .getState()
      .mentor.data!.threads.filter(
        t => t.type === 'task' && t.status !== 'done',
      );
    const target = tasks[tasks.length > 1 ? 1 : 0];
    if (tasks.length > 1)
      await fireEvent.press(
        screen.getByTestId(`mentor.compose.task.${target.id}`),
      );
    const before = target.messages.length;
    await fireEvent.changeText(
      screen.getByTestId('mentor.compose.text'),
      'Can I split this into two pull requests?',
    );
    await fireEvent.press(screen.getByTestId('mentor.compose.send'));
    expect(await screen.findByTestId('mentor.compose.sent')).toBeTruthy();
    const after = store
      .getState()
      .mentor.data!.threads.find(t => t.id === target.id)!;
    expect(after.messages.length).toBeGreaterThan(before);
    expect(after.messages[after.messages.length - 1].text).toBe(
      'Can I split this into two pull requests?',
    );
  });
});
