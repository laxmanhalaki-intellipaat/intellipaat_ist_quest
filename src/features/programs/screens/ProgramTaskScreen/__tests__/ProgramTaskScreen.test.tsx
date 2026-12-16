import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { ProgramTaskScreen } from '../ProgramTaskScreen';

let mockParams: { taskId: string } = { taskId: '2' };
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
  useRoute: () => ({ params: mockParams }),
}));

beforeEach(() => {
  mockParams = { taskId: '2' };
  jest.spyOn(toast, 'success').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('ProgramTaskScreen', () => {
  it('shows details, history and the mentor review', async () => {
    // task 2 of the /quest/mentor sample: changes requested by Ethan
    await renderWithProviders(<ProgramTaskScreen />);
    expect(await screen.findByTestId('task.title')).toHaveTextContent(
      /^Fix issue #214: event dates show in UTC/,
    );
    expect(screen.getByTestId('task.details')).toHaveTextContent(
      /Pull request/,
    );
    expect(screen.getByTestId('task.status')).toHaveTextContent(
      'Changes asked',
    );
    expect(screen.getByTestId('task.msg.2-review')).toHaveTextContent(
      /please add a test/,
    );
  });

  it('sends a reply to the server; send is disabled when empty', async () => {
    await renderWithProviders(<ProgramTaskScreen />);
    await screen.findByTestId('task.thread');
    expect(screen.getByTestId('task.send')).toBeDisabled();
    await fireEvent.changeText(
      screen.getByTestId('task.reply'),
      'Old format works now.',
    );
    await fireEvent.press(screen.getByTestId('task.send'));
    expect(toast.success).toHaveBeenCalledWith(
      'Reply sent. Ethan gets a notification',
    );
    // sent to POST /quest/mentor/tasks/2/messages; the thread comes back from the server
    expect(await screen.findByTestId('task.thread')).toHaveTextContent(
      /Old format works now\./,
    );
    expect(screen.getByTestId('task.reply').props.value).toBe('');
  });

  it('shows an error for an unknown task', async () => {
    mockParams = { taskId: 'nope' };
    await renderWithProviders(<ProgramTaskScreen />);
    expect(await screen.findByTestId('task.error')).toBeTruthy();
  });
});
