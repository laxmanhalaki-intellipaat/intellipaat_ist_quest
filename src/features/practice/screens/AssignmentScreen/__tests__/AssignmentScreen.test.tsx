import React from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { AssignmentScreen } from '../AssignmentScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
let mockCanGoBack = true;
const mockListeners: Record<string, () => void> = {};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: () => mockCanGoBack,
    addListener: (event: string, cb: () => void) => {
      mockListeners[event] = cb;
      return () => delete mockListeners[event];
    },
  }),
  useRoute: () => ({
    key: 'assignment',
    name: 'Assignment',
    params: { assignmentId: '1' },
  }),
}));

beforeEach(() => {
  mockNavigate.mockClear();
  mockGoBack.mockClear();
  mockCanGoBack = true;
  jest.useFakeTimers({
    now: new Date('2026-12-17T10:00:00+00:00'),
    doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval'],
  });
});

afterEach(() => jest.useRealTimers());

// Data: GET /quest/assignments/1 (real sample: Week 1 practice, 1 of 3 solved)
describe('AssignmentScreen', () => {
  it('shows the task: due date, instructions, solved count, problems', async () => {
    await renderWithProviders(<AssignmentScreen />);
    expect(
      await screen.findByText('Week 1 practice: Arrays and Strings'),
    ).toBeTruthy();
    expect(screen.getByText('Due 18 Dec 2026, 11:59 pm')).toBeTruthy();
    expect(screen.getByTestId('assignment.description')).toHaveTextContent(
      /^Solve all three problems before Sunday night/,
    );
    expect(screen.getByTestId('assignment.solved')).toHaveTextContent(
      '1/3 solved',
    );
    expect(screen.getByTestId('assignment.status')).toHaveTextContent(
      'In progress',
    );
    expect(screen.getByTestId('assignment.problem.1')).toHaveProp(
      'accessibilityLabel',
      'Two Sum, Easy, solved',
    );
    expect(screen.getByTestId('assignment.problem.4')).toHaveTextContent(
      /Maximum Subarray Sum.*Medium/,
    );
  });

  it('opens a problem in Code Lab with the assignment', async () => {
    await renderWithProviders(<AssignmentScreen />);
    await fireEvent.press(await screen.findByTestId('assignment.problem.3'));
    expect(mockNavigate).toHaveBeenCalledWith('CodeLab', {
      problemId: '3',
      assignmentId: '1',
    });
  });

  it('reloads when the student comes back from Code Lab', async () => {
    let calls = 0;
    server.use(
      http.get('*/quest/assignments/1', () => {
        calls += 1;
        const a = sample('assignment');
        return HttpResponse.json(
          calls === 1 ? a : { ...a, progress: { ...a.progress, solved: 2 } },
        );
      }),
    );
    await renderWithProviders(<AssignmentScreen />);
    expect(await screen.findByText('1/3 solved')).toBeTruthy();
    await act(async () => {
      mockListeners.blur?.();
      mockListeners.focus?.();
    });
    expect(await screen.findByText('2/3 solved')).toBeTruthy();
  });

  it('back returns to the previous screen, or Practice', async () => {
    await renderWithProviders(<AssignmentScreen />);
    await fireEvent.press(await screen.findByTestId('assignment.back'));
    expect(mockGoBack).toHaveBeenCalled();
    mockCanGoBack = false;
    await fireEvent.press(screen.getByTestId('assignment.back'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'PracticeTab',
    });
  });

  it('shows an error with retry when loading fails', async () => {
    server.use(
      http.get('*/quest/assignments/1', () =>
        HttpResponse.json(
          { code: 'x', message: 'down', data: { status: 500 } },
          { status: 500 },
        ),
      ),
    );
    await renderWithProviders(<AssignmentScreen />);
    expect(await screen.findByText("Couldn't load this task")).toBeTruthy();
  });
});
