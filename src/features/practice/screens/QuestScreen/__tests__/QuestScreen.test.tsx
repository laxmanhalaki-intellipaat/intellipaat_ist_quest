import React from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { QuestScreen } from '../QuestScreen';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
let mockCanGoBack = true;
let mockQuestId = '4';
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
    key: 'quest',
    name: 'Quest',
    params: { questId: mockQuestId },
  }),
}));

beforeEach(() => {
  mockNavigate.mockClear();
  mockGoBack.mockClear();
  mockCanGoBack = true;
  mockQuestId = '4';
});

// Data: GET /quest/mini-quests/4 (real sample: Daily Warm-up, 2 easy problems)
describe('QuestScreen', () => {
  it('shows the quest like the web: window, description, solved count, problems', async () => {
    await renderWithProviders(<QuestScreen />);
    expect(await screen.findByText('Daily Warm-up')).toBeTruthy();
    expect(
      screen.getByText('14 Dec 2026, 12:00 am – 14 Dec 2026, 11:59 pm'),
    ).toBeTruthy();
    expect(screen.getByTestId('quest.description')).toHaveTextContent(
      "Solve any one of today's two problems to keep your streak going.",
    );
    expect(screen.getByTestId('quest.solved')).toHaveTextContent('0/2 solved');
    expect(screen.getByTestId('quest.status')).toHaveTextContent('Not started');
    expect(screen.getByTestId('quest.problem.3')).toHaveTextContent(
      /Reverse the Words.*Easy/,
    );
    expect(screen.getByTestId('quest.problem.2')).toHaveTextContent(
      /Balanced Brackets.*Easy/,
    );
    expect(screen.queryByTestId('quest.note')).toBeNull();
  });

  it('opens a problem in Code Lab in quest mode', async () => {
    await renderWithProviders(<QuestScreen />);
    await fireEvent.press(await screen.findByTestId('quest.problem.2'));
    expect(mockNavigate).toHaveBeenCalledWith('CodeLab', {
      problemId: '2',
      mode: 'quest',
      questId: '4',
    });
  });

  it('reloads when the student comes back from Code Lab', async () => {
    let calls = 0;
    server.use(
      http.get('*/quest/mini-quests/4', () => {
        calls += 1;
        const q = sample('miniQuest');
        return HttpResponse.json(
          calls === 1
            ? q
            : {
                ...q,
                state: 'completed',
                items_done: 1,
                problems: q.problems!.map(p =>
                  p.problem_id === 3 ? { ...p, solved: true } : p,
                ),
              },
        );
      }),
    );
    await renderWithProviders(<QuestScreen />);
    expect(await screen.findByText('0/2 solved')).toBeTruthy();
    // first focus does not reload
    await act(async () => mockListeners.focus?.());
    expect(calls).toBe(1);
    await act(async () => {
      mockListeners.blur?.();
      mockListeners.focus?.();
    });
    expect(await screen.findByText('1/2 solved')).toBeTruthy();
    expect(screen.getByTestId('quest.status')).toHaveTextContent('Completed');
    expect(screen.getByTestId('quest.problem.3')).toHaveProp(
      'accessibilityLabel',
      'Reverse the Words, Easy, solved',
    );
    expect(
      screen.getByTestId('quest.problem.3.solved', {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
  });

  it('an upcoming quest lists its problems but does not open them', async () => {
    server.use(
      http.get('*/quest/mini-quests/4', () =>
        HttpResponse.json({ ...sample('miniQuest'), window: 'upcoming' }),
      ),
    );
    await renderWithProviders(<QuestScreen />);
    expect(await screen.findByTestId('quest.note')).toHaveTextContent(
      'This quest opens on 14 Dec 2026, 12:00 am.',
    );
    await fireEvent.press(screen.getByTestId('quest.problem.3'));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('back returns to the previous screen, or the Daily quests tab', async () => {
    await renderWithProviders(<QuestScreen />);
    await fireEvent.press(await screen.findByTestId('quest.back'));
    expect(mockGoBack).toHaveBeenCalled();
    mockCanGoBack = false;
    await fireEvent.press(screen.getByTestId('quest.back'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', {
      screen: 'PracticeTab',
      params: { tab: 'quests' },
    });
  });

  it('shows an error with retry when the quest is not found', async () => {
    mockQuestId = '999';
    await renderWithProviders(<QuestScreen />);
    expect(await screen.findByText("Couldn't load this quest")).toBeTruthy();
    expect(screen.getByText('Mini Quest not found.')).toBeTruthy();
  });
});
