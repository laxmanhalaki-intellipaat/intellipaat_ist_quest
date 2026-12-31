import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { PracticeScreen } from '../PracticeScreen';

const mockNavigate = jest.fn();
const mockRoute: { params?: { tab?: string; skillId?: string } } = {};
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: jest.fn(),
    addListener: () => () => undefined,
  }),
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

  it('loads without daily quests when the server has no such route', async () => {
    server.use(
      http.get('*/quest/mini-quests', () =>
        HttpResponse.json(
          { code: 'rest_no_route', message: 'No route', data: { status: 404 } },
          { status: 404 },
        ),
      ),
    );
    await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByText('Something new to try')).toBeTruthy();
    expect(screen.queryByText("Counts for today's quest")).toBeNull();
    await fireEvent.press(screen.getByTestId('practice.tabs.all'));
    expect(screen.getAllByTestId(/^practice\.problem\./)).toHaveLength(5);
  });

  it('still shows an error when daily quests fail for another reason', async () => {
    server.use(
      http.get('*/quest/mini-quests', () =>
        HttpResponse.json(
          { code: 'x', message: 'down', data: { status: 500 } },
          { status: 500 },
        ),
      ),
    );
    await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByTestId('practice.error')).toBeTruthy();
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

  it("Learn's link opens All problems filtered by that skill", async () => {
    mockRoute.params = { tab: 'all', skillId: '1' };
    const { store } = await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByTestId('practice.all')).toBeTruthy();
    expect(store.getState().practice.filters.skillId).toBe('1');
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

  it('lists topics with their progress and opens one', async () => {
    mockRoute.params = { tab: 'topics' };
    await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByTestId('practice.topic.1')).toBeTruthy();
    expect(
      screen.getByText('2 problem sets · 4 problems · 2 solved'),
    ).toBeTruthy();
    expect(
      screen.getByText('1 problem set · 1 problem · 0 solved'),
    ).toBeTruthy();
    expect(
      screen.getByText('Pick a topic and practise its problems in any order'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByTestId('practice.topic.1.open'));
    expect(mockNavigate).toHaveBeenCalledWith('Topic', { topicId: '1' });
  });

  it('lists assignments and opens one', async () => {
    mockRoute.params = { tab: 'assignments' };
    await renderWithProviders(<PracticeScreen />);
    expect(
      await screen.findByText('1 of 3 solved · due 18 Dec 2026, 11:59 pm'),
    ).toBeTruthy();
    expect(screen.getByText('Assignments from your faculty')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('practice.assignment.1.open'));
    expect(mockNavigate).toHaveBeenCalledWith('Assignment', {
      assignmentId: '1',
      backLabel: 'Assignments',
    });
  });

  it('lists submissions a page at a time and opens one', async () => {
    const all = Array.from({ length: 30 }, (_, i) => ({
      ...sample('submissions').items[0],
      id: 100 - i,
    }));
    server.use(
      http.get('*/quest/submissions', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'));
        return HttpResponse.json({
          items: all.slice((page - 1) * 25, page * 25),
          total: 30,
        });
      }),
    );
    mockRoute.params = { tab: 'submissions' };
    await renderWithProviders(<PracticeScreen />);
    await screen.findByTestId('practice.submission.100');
    const rows = () => screen.getAllByTestId(/^practice\.submission\.\d+$/);
    expect(rows()).toHaveLength(25);
    expect(rows()[0]).toHaveTextContent(/#100 · assignment · python/);
    await fireEvent.press(screen.getByTestId('practice.submissions.more'));
    await waitFor(() => expect(rows()).toHaveLength(30));
    expect(screen.queryByTestId('practice.submissions.more')).toBeNull();
    await fireEvent.press(screen.getByTestId('practice.submission.71'));
    expect(mockNavigate).toHaveBeenCalledWith('Submission', {
      submissionId: '71',
    });
  });

  it.each([
    ['topics', 'topics', 'No topics for you yet'],
    ['assignments', 'assignments', 'No assignments for you yet'],
    ['submissions', 'submissions', 'No submissions yet'],
  ])('%s: empty, and an error with retry', async (tab, path, title) => {
    server.use(
      http.get(
        `*/quest/${path}`,
        () => HttpResponse.json({ code: 'x', message: 'No' }, { status: 500 }),
        { once: true },
      ),
      http.get(`*/quest/${path}`, () =>
        HttpResponse.json({ items: [], total: 0 }),
      ),
    );
    mockRoute.params = { tab };
    await renderWithProviders(<PracticeScreen />);
    expect(await screen.findByTestId(`practice.${tab}.error`)).toBeTruthy();
    await fireEvent.press(screen.getByText('Retry'));
    expect(await screen.findByText(title)).toBeTruthy();
  });

  it('filters by skill and sorts through the server', async () => {
    const asked: string[] = [];
    server.events.on('request:start', ({ request }) => {
      const u = new URL(request.url);
      if (u.pathname.endsWith('/quest/problems')) asked.push(u.search);
    });
    await renderWithProviders(<PracticeScreen />);
    await fireEvent.press(await screen.findByTestId('practice.tabs.all'));
    const ids = () =>
      screen
        .getAllByTestId(/^practice\.problem\.\d+$/)
        .map(r => String(r.props.testID).split('.').pop());
    const choose = async (filter: string, option: string) => {
      await fireEvent.press(
        await screen.findByTestId(`practice.filter.${filter}`),
      );
      await fireEvent.press(
        screen.getByTestId(`practice.filter.${filter}.${option}`),
      );
    };
    expect(ids()).toEqual(['5', '4', '3', '2', '1']);

    await choose('sort', 'oldest');
    await waitFor(() => expect(ids()).toEqual(['1', '2', '3', '4', '5']));
    await choose('skill', '1');
    await waitFor(() => expect(ids()).toEqual(['3', '5']));
    expect(screen.getByTestId('practice.filter.skill')).toHaveTextContent(
      'Year 1 Programming Path',
    );
    expect(asked.at(-1)).toContain('skill=1');
    expect(asked.at(-1)).toContain('sort=oldest');

    await choose('skill', 'any');
    await choose('sort', 'any');
    await waitFor(() => expect(ids()).toEqual(['5', '4', '3', '2', '1']));
    server.events.removeAllListeners();
  });

  it('closes the open dropdown on a tap outside, keeping the choice', async () => {
    await renderWithProviders(<PracticeScreen />);
    await fireEvent.press(await screen.findByTestId('practice.tabs.all'));
    await fireEvent.press(screen.getByTestId('practice.filter.sort'));
    expect(screen.getByTestId('practice.filter.sort.menu')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('practice.filter.sort.backdrop'));
    expect(screen.queryByTestId('practice.filter.sort.menu')).toBeNull();
    expect(screen.getByTestId('practice.filter.sort')).toHaveTextContent(
      'Newest',
    );
  });

  it('shows an error with retry when sorting fails', async () => {
    await renderWithProviders(<PracticeScreen />);
    await fireEvent.press(await screen.findByTestId('practice.tabs.all'));
    server.use(
      http.get(
        '*/quest/problems',
        () => HttpResponse.json({ code: 'x', message: 'No' }, { status: 500 }),
        { once: true },
      ),
    );
    await fireEvent.press(screen.getByTestId('practice.filter.sort'));
    await fireEvent.press(screen.getByTestId('practice.filter.sort.title'));
    expect(await screen.findByTestId('practice.list.error')).toBeTruthy();
    await fireEvent.press(screen.getByText('Retry'));
    expect(await screen.findByTestId('practice.problem.2')).toBeTruthy();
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
