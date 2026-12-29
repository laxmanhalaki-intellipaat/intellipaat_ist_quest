import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { PracticeScreen } from '../PracticeScreen';

const mockNavigate = jest.fn();
const mockRoute: { params?: { tab?: string } } = {};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => mockRoute,
}));

beforeEach(() => {
  mockNavigate.mockClear();
  mockRoute.params = undefined;
});

// Samples: 5 problems (Number of Islands saved, Maximum Subarray Sum tried),
// Daily Warm-up open (Reverse the Words, Balanced Brackets), one upcoming.
describe('PracticeScreen', () => {
  it('shows the web\'s "For you" cards and opens each one', async () => {
    await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByText('Task from your mentor')).toBeTruthy();
    expect(screen.getByText("Counts for today's quest")).toBeTruthy();
    expect(screen.getByText('Something new to try')).toBeTruthy();
    expect(screen.getByText('Due 18 Dec 2026, 11:59 pm')).toBeTruthy();
    // the badge counts open quests only
    expect(screen.getByTestId('practice.tabs.quests')).toHaveTextContent(/1/);
    // tried problems: skill and level, the tags as sent, then the time
    expect(screen.getByText('Pick up where you stopped')).toBeTruthy();
    expect(
      screen.getByText('DSA L1 · arrays · dynamic-programming · ~30 min'),
    ).toBeTruthy();

    // Open task → the assignment overview
    await fireEvent.press(screen.getByTestId('practice.pick.open.a1'));
    expect(mockNavigate).toHaveBeenCalledWith('Assignment', {
      assignmentId: '1',
    });
    // Something new to try → that problem
    await fireEvent.press(screen.getByTestId('practice.pick.open.p5'));
    expect(mockNavigate).toHaveBeenCalledWith('CodeLab', { problemId: '5' });
    // Open quest → the Daily quests tab
    await fireEvent.press(screen.getByTestId('practice.pick.open.q4'));
    expect(screen.queryByTestId('practice.for')).toBeNull();
  });

  it('opens on the tab the link asks for, again after switching tabs', async () => {
    mockRoute.params = { tab: 'all' };
    const { rerender } = await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByTestId('practice.all')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('practice.tabs.for'));
    expect(screen.queryByTestId('practice.all')).toBeNull();
    // the same link followed again: new params object, same tab
    mockRoute.params = { tab: 'all' };
    await rerender(<PracticeScreen />);
    expect(await screen.findByTestId('practice.all')).toBeTruthy();
  });

  it('searches and clears the catalogue', async () => {
    await renderWithProviders(<PracticeScreen />);
    await fireEvent.press(await screen.findByTestId('practice.tabs.all'));
    expect(screen.getAllByTestId(/^practice\.problem\./)).toHaveLength(5);
    await fireEvent.changeText(screen.getByTestId('practice.search'), 'graphs');
    expect(screen.getAllByTestId(/^practice\.problem\./)).toHaveLength(1);
    await fireEvent.changeText(
      screen.getByTestId('practice.search'),
      'nothing like this',
    );
    expect(screen.getByText('No problems found')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('practice.clear'));
    expect(screen.getAllByTestId(/^practice\.problem\./)).toHaveLength(5);
  });

  it('removes a bookmark with DELETE /quest/problems/{id}/bookmark', async () => {
    const calls: string[] = [];
    server.use(
      http.delete('*/quest/problems/:id/bookmark', ({ params }) => {
        calls.push(String(params.id));
        return HttpResponse.json({ bookmarked: false });
      }),
    );
    const { store } = await renderWithProviders(<PracticeScreen />);
    await fireEvent.press(await screen.findByTestId('practice.tabs.saved'));
    expect(screen.getByText('Number of Islands')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('practice.bookmark.5'));
    expect(screen.getByText('Nothing saved yet')).toBeTruthy();
    expect(store.getState().practice.bookmarks['5']).toBeUndefined();
    await waitFor(() => expect(calls).toEqual(['5']));
  });

  it("opens on the quests tab: streak calendar and each quest's overview", async () => {
    mockRoute.params = { tab: 'quests' };
    await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByTestId('practice.calendar')).toBeTruthy();
    expect(screen.getByText('4-day streak')).toBeTruthy();
    expect(screen.getByTestId('practice.quest.4.open')).toHaveTextContent(
      'Start quest',
    );
    await fireEvent.press(screen.getByTestId('practice.quest.4.open'));
    expect(mockNavigate).toHaveBeenCalledWith('Quest', { questId: '4' });
    // an upcoming quest can't be opened yet
    const upcoming = screen.getByTestId('practice.quest.7.open');
    expect(upcoming).toHaveTextContent('Coming soon');
    expect(upcoming).toBeDisabled();
    mockNavigate.mockClear();
    await fireEvent.press(upcoming);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
