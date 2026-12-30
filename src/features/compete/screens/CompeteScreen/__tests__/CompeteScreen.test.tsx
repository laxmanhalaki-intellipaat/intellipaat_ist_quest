import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import {
  competeHandlers,
  contestVariants,
} from '../../../__mocks__/compete.samples';
import { CompeteScreen } from '../CompeteScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
}));

beforeEach(() => {
  server.use(...competeHandlers());
  mockNavigate.mockClear();
  jest.spyOn(toast, 'success').mockImplementation(() => undefined);
  jest.spyOn(toast, 'error').mockImplementation(() => undefined);
  jest.spyOn(toast, 'neutral').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('CompeteScreen', () => {
  it('shows the live contest and opens the room', async () => {
    await renderWithProviders(<CompeteScreen />);
    expect(await screen.findByTestId('compete.live')).toBeTruthy();
    expect(screen.getByText('Open for registration')).toBeTruthy();
    // December Long Challenge (running, registered): 0 of 2 solved
    expect(screen.getByTestId('compete.live')).toHaveTextContent(
      'December Long Challenge',
      { exact: false },
    );
    expect(screen.getByTestId('compete.contest.21.capacity')).toHaveTextContent(
      '412 / 600',
      { exact: false },
    );
    // already registered on the server
    expect(screen.getByTestId('compete.contest.3.registered')).toBeTruthy();
    // registration closed: a disabled button, no Register
    const closed = screen.getByTestId('compete.contest.24.closed');
    expect(closed).toBeDisabled();
    expect(closed).toHaveTextContent('Registration closed');
    expect(screen.queryByTestId('compete.contest.24.register')).toBeNull();
    await fireEvent.press(screen.getByTestId('compete.live.join'));
    expect(mockNavigate).toHaveBeenCalledWith('ContestRoom', {
      contestId: '2',
    });
  });

  it('registers through the 3-step sheet (needs "I agree")', async () => {
    const { store } = await renderWithProviders(<CompeteScreen />);
    await fireEvent.press(
      await screen.findByTestId('compete.contest.21.register'),
    );
    expect(screen.getByTestId('compete.register.step')).toHaveTextContent(
      'Step 1 of 3 · Eligibility',
      { exact: false },
    );
    await fireEvent.press(screen.getByTestId('compete.register.next'));
    expect(screen.getByTestId('compete.register.step')).toHaveTextContent(
      'Your details',
      { exact: false },
    );
    await fireEvent.press(screen.getByTestId('compete.register.next'));
    await fireEvent.press(screen.getByTestId('compete.register.submit'));
    expect(toast.error).toHaveBeenCalledWith(
      'Please tick "I agree" to continue',
      expect.anything(),
    );
    await fireEvent.press(screen.getByTestId('compete.register.agree'));
    await fireEvent.press(screen.getByTestId('compete.register.submit'));
    expect(await screen.findByTestId('compete.register.done')).toBeTruthy();
    expect(store.getState().compete.registered['21']).toBe(true);
    await fireEvent.press(screen.getByTestId('compete.register.close'));
    expect(screen.getByTestId('compete.contest.21.registered')).toBeTruthy();
    expect(screen.getByTestId('compete.contest.21.capacity')).toHaveTextContent(
      '413 / 600',
      { exact: false },
    );
  });

  it('joins and leaves the waitlist of a full contest, sets a reminder', async () => {
    await renderWithProviders(<CompeteScreen />);
    await fireEvent.press(
      await screen.findByTestId('compete.contest.22.waitlist'),
    );
    expect(
      screen.getByTestId('compete.contest.22.waitlisted'),
    ).toHaveTextContent('Waitlist #4', { exact: false });
    await fireEvent.press(screen.getByTestId('compete.contest.22.waitlist'));
    expect(toast.neutral).toHaveBeenCalledWith(
      'Removed from the waitlist',
      expect.anything(),
    );
    await fireEvent.press(screen.getByTestId('compete.contest.23.remind'));
    expect(toast.success).toHaveBeenCalledWith(
      "We'll remind you when registration opens",
      expect.anything(),
    );
    expect(screen.getByText('Reminder set')).toBeTruthy();
  });

  it('hackathons tab: view details and claim an outside hackathon', async () => {
    await renderWithProviders(<CompeteScreen />);
    await screen.findByTestId('compete.live');
    await fireEvent.press(screen.getByText('Hackathons'));
    const card = screen.getByTestId('compete.hackathon.1');
    expect(card).toHaveTextContent('IST Build Sprint 2027', { exact: false });
    expect(card).toHaveTextContent('IST hackathon', { exact: false });
    expect(card).toHaveTextContent('Teams of 2 to 4 · 28 to 29 Dec · Hybrid', {
      exact: false,
    });
    expect(card).toHaveTextContent('Registration closes Sat, 26 Dec', {
      exact: false,
    });
    // the deadline says it's open, so no status tag
    expect(screen.queryByTestId('compete.hackathon.1.status')).toBeNull();
    expect(screen.queryByTestId('compete.hackathon.1.registered')).toBeNull();
    await fireEvent.press(screen.getByTestId('compete.hackathon.1.open'));
    expect(mockNavigate).toHaveBeenCalledWith('Hackathon', {
      hackathonId: '1',
    });

    await fireEvent.press(screen.getByTestId('compete.outside.add'));
    await fireEvent.press(screen.getByTestId('compete.outside.submit'));
    expect(toast.error).toHaveBeenCalledWith(
      'Please add the event name',
      expect.anything(),
    );
    await fireEvent.changeText(
      screen.getByTestId('compete.outside.name'),
      'Smart India Hackathon 2026',
    );
    await fireEvent.press(screen.getByText('Finalist'));
    await fireEvent.press(screen.getByTestId('compete.outside.submit'));
    expect(
      await screen.findByTestId('compete.outside.claim'),
    ).toHaveTextContent('Smart India Hackathon 2026 · Finalist', {
      exact: false,
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Sent for checking',
      expect.anything(),
    );
  });

  it('my results tab opens a result; Programs is not part of Compete', async () => {
    await renderWithProviders(<CompeteScreen />);
    await screen.findByTestId('compete.live');
    await fireEvent.press(screen.getByText('My results'));
    // Weekly Contest #1: final, 2nd of 4 (rank from /quest/icpc)
    expect(screen.getByTestId('compete.result.1')).toHaveTextContent(
      '2nd of 4',
      { exact: false },
    );
    await fireEvent.press(screen.getByTestId('compete.result.1'));
    expect(mockNavigate).toHaveBeenCalledWith('ContestResults', {
      contestId: '1',
    });
    expect(screen.queryByText('Programs')).toBeNull();
  });

  describe('teams tab', () => {
    const calls: { path: string; body: unknown }[] = [];
    const record = (path: string, reply: object, status = 200) =>
      http.post(`*${path}`, async ({ request }) => {
        const text = await request.text();
        calls.push({ path, body: text ? JSON.parse(text) : null });
        return HttpResponse.json(reply, { status });
      });
    const openTeams = async () => {
      await renderWithProviders(<CompeteScreen />);
      await screen.findByTestId('compete.live');
      await fireEvent.press(screen.getByText('Teams'));
      await screen.findByTestId('compete.teams');
    };
    beforeEach(() => {
      calls.length = 0;
      server.use(
        http.get('*/quest/teams', () => HttpResponse.json(sample('teams'))),
      );
    });

    it('lists my teams and answers an invitation', async () => {
      server.use(
        record('/quest/team-invites/3/accept', { status: 'accepted' }),
      );
      await openTeams();
      expect(screen.getByTestId('compete.team.1.meta')).toHaveTextContent(
        'Contest #4 · 2/3 members (min 2)',
      );
      expect(screen.getByTestId('compete.team.1.status')).toHaveTextContent(
        'Forming',
      );
      expect(screen.getByTestId('compete.team.1.invite.2')).toHaveTextContent(
        'Ravi Pune',
        { exact: false },
      );
      expect(screen.getByTestId('compete.invite.3')).toHaveTextContent(
        'ICPC · from Ishaan ICPC · expires 19 Dec',
        { exact: false },
      );
      await fireEvent.press(screen.getByTestId('compete.invite.3.accept'));
      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          'You joined the team',
          expect.anything(),
        ),
      );
      expect(calls).toHaveLength(1);
    });

    it('locks after asking, and keeps the server message when leaving fails', async () => {
      server.use(
        record('/quest/teams/1/lock', sample('teams').teams[0]),
        record(
          '/quest/teams/1/leave',
          { code: 'qst_conflict', message: 'The team changed. Reload.' },
          409,
        ),
      );
      await openTeams();
      await fireEvent.press(screen.getByTestId('compete.team.1.lock'));
      expect(calls).toHaveLength(0);
      await fireEvent.press(
        screen.getByTestId('compete.team.1.confirm.confirm'),
      );
      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          'Team locked',
          expect.anything(),
        ),
      );
      await waitFor(() =>
        expect(screen.getByTestId('compete.team.1.leave')).toBeEnabled(),
      );
      await fireEvent.press(screen.getByTestId('compete.team.1.leave'));
      await fireEvent.press(
        screen.getByTestId('compete.team.1.confirm.confirm'),
      );
      expect(
        await screen.findByTestId('compete.team.1.error'),
      ).toHaveTextContent('The team changed. Reload.');
    });

    it('locked and too-small teams limit what the student can do', async () => {
      const [team] = sample('teams').teams;
      server.use(
        http.get('*/quest/teams', () =>
          HttpResponse.json({
            invites: [],
            teams: [
              { ...team, id: 5, status: 'locked' },
              { ...team, id: 6, min_size: 3 },
              { ...team, id: 7, is_captain: false },
            ],
          }),
        ),
      );
      await openTeams();
      expect(screen.queryByTestId('compete.team.5.leave')).toBeNull();
      expect(screen.queryByTestId('compete.team.5.lock')).toBeNull();
      expect(screen.getByTestId('compete.team.6.lock')).toBeDisabled();
      expect(screen.queryByTestId('compete.team.7.lock')).toBeNull();
      expect(screen.getByTestId('compete.team.7.leave')).toBeEnabled();
    });

    it('creates practice and contest teams', async () => {
      const [first] = contestVariants().slice(-1);
      server.use(
        http.get('*/quest/contests', () =>
          HttpResponse.json({
            items: [
              {
                ...first,
                id: 30,
                title: 'Team Cup',
                participation: 'team',
                phase: 'registration_open',
                registration_closes_at: null,
                registration: null,
              },
            ],
            server_time: sample('contests').server_time,
          }),
        ),
        record('/quest/teams', sample('teams').teams[0], 201),
      );
      await renderWithProviders(<CompeteScreen />);
      await screen.findByTestId('compete.contest.30');
      await fireEvent.press(screen.getByText('Teams'));

      const create = async (purpose: string) => {
        await fireEvent.press(await screen.findByTestId('compete.team.new'));
        expect(screen.getByTestId('compete.team.submit')).toBeDisabled();
        await fireEvent.changeText(
          screen.getByTestId('compete.team.name'),
          ' Null Pointers ',
        );
        // closed until pressed; shows the default choice
        expect(screen.getByTestId('compete.team.for')).toHaveTextContent(
          'ICPC season (3 members)',
        );
        expect(screen.queryByTestId('compete.team.for.menu')).toBeNull();
        await fireEvent.press(screen.getByTestId('compete.team.for'));
        await fireEvent.press(
          screen.getByTestId(`compete.team.for.${purpose}`),
        );
        expect(screen.queryByTestId('compete.team.for.menu')).toBeNull();
        await fireEvent.press(screen.getByTestId('compete.team.submit'));
        await waitFor(() =>
          expect(screen.queryByTestId('compete.team.submit')).toBeNull(),
        );
      };
      await create('general');
      await create('contest');
      expect(calls.map(c => c.body)).toEqual([
        { name: 'Null Pointers', context_type: 'general' },
        { name: 'Null Pointers', context_type: 'contest', context_id: 30 },
      ]);
    });
  });
});
