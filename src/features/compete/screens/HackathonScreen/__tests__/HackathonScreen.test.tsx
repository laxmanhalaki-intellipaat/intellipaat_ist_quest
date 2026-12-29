import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { openLink } from '@services/links/openLink';
import { openWebApp } from '@services/links/webApp';
import { server } from '@test/msw/server';
import { renderWithProviders } from '@test/renderWithProviders';
import { toast } from '@ui';
import { hackathonServer } from '../../../__mocks__/compete.samples';
import { HackathonScreen } from '../HackathonScreen';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
  useRoute: () => ({ params: { hackathonId: 'ist-build-sprint-2027' } }),
}));
jest.mock('@services/links/openLink', () => ({
  openLink: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('@services/links/webApp', () => ({
  openWebApp: jest.fn(() => Promise.resolve(true)),
}));

beforeEach(() => {
  jest.spyOn(toast, 'success').mockImplementation(() => undefined);
  jest.spyOn(toast, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.clearAllMocks());

function serve(patch?: Parameters<typeof hackathonServer>[0]) {
  const s = hackathonServer(patch);
  server.use(...s.handlers);
  return s.state;
}

describe('HackathonScreen', () => {
  it('shows the hub: overview, rules, tracks, statements, rounds', async () => {
    serve();
    await renderWithProviders(<HackathonScreen />);
    expect(await screen.findByTestId('hack.title')).toHaveTextContent(
      'IST Build Sprint 2027',
    );
    expect(screen.getByTestId('hack.status')).toHaveTextContent(
      'Registration open',
      { exact: false },
    );
    expect(screen.getByTestId('hack.overview')).toHaveTextContent(
      'Must be from your campus',
      { exact: false },
    );
    expect(screen.getByTestId('hack.rules')).toHaveTextContent(
      'The jury decision is final.',
      { exact: false },
    );
    expect(screen.getByTestId('hack.tracks')).toHaveTextContent(
      'Sustainability',
      { exact: false },
    );
    expect(screen.getByTestId('hack.problem.4.capacity')).toHaveTextContent(
      '0 of 10 teams',
    );
    expect(screen.getByTestId('hack.problem.4.version')).toHaveTextContent(
      'Version 2 · updated 14 Dec',
      { exact: false },
    );
    // resources and the full text open with "Read more"
    expect(screen.queryByTestId('hack.problem.2.resource.1')).toBeNull();
    await fireEvent.press(screen.getByTestId('hack.problem.2.more'));
    await fireEvent.press(screen.getByTestId('hack.problem.2.resource.1'));
    expect(openLink).toHaveBeenCalledWith(
      'https://example.test/hackathon/timetable.json',
      { title: 'Sample timetable (JSON)' },
    );
    expect(screen.getByTestId('hack.round.1')).toHaveTextContent(
      'Register to submit.',
      { exact: false },
    );
    expect(screen.getByTestId('hack.round.2')).toHaveTextContent('Coming up', {
      exact: false,
    });
  });

  it('shows the blocker instead of the Register button', async () => {
    serve();
    await renderWithProviders(<HackathonScreen />);
    expect(
      await screen.findByTestId('hack.blocker.team_required'),
    ).toHaveTextContent('Form a team of 2–4 first.');
    expect(screen.queryByTestId('hack.register')).toBeNull();
    // can't pick a problem before registration is possible
    expect(screen.queryByTestId('hack.problem.1.choose')).toBeNull();
    expect(screen.getByTestId('hack.team.create')).toBeTruthy();
  });

  it('create a team → invite → lock → pick a problem → register', async () => {
    const state = serve();
    await renderWithProviders(<HackathonScreen />);
    await fireEvent.changeText(
      await screen.findByTestId('hack.team.name'),
      'Queue Busters',
    );
    await fireEvent.press(screen.getByTestId('hack.team.create'));
    expect(await screen.findByTestId('hack.team.title')).toHaveTextContent(
      'Queue Busters · 1 of 4',
    );
    expect(screen.getByTestId('hack.blocker.team_not_locked')).toBeTruthy();

    // unknown student: the server's message shows inline
    await fireEvent.changeText(
      screen.getByTestId('hack.team.inviteInput'),
      'nobody',
    );
    await fireEvent.press(screen.getByTestId('hack.team.inviteSend'));
    expect(
      await screen.findByText('We could not find that student.'),
    ).toBeTruthy();

    await fireEvent.changeText(
      screen.getByTestId('hack.team.inviteInput'),
      'asha@ist.edu.in',
    );
    await fireEvent.press(screen.getByTestId('hack.team.inviteSend'));
    expect(await screen.findByTestId('hack.team.invite.5')).toHaveTextContent(
      'Asha Rao',
      { exact: false },
    );

    await fireEvent.press(screen.getByTestId('hack.team.lock'));
    expect(await screen.findByTestId('hack.team.locked')).toBeTruthy();
    expect(screen.getByTestId('hack.team.member.17')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('hack.problem.4.choose'));
    expect(screen.getByTestId('hack.problem.4.chosen')).toBeTruthy();
    expect(screen.getByTestId('hack.registration')).toHaveTextContent(
      'Your problem: Lost and found on campus.',
      { exact: false },
    );
    // needs "I accept the rules"
    expect(screen.getByTestId('hack.register')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('hack.register.accept'));
    await fireEvent.press(screen.getByTestId('hack.register'));
    expect(await screen.findByTestId('hack.registered')).toHaveTextContent(
      'Queue Busters registered',
      { exact: false },
    );

    expect(state.calls).toEqual([
      {
        path: '/quest/teams',
        body: {
          name: 'Queue Busters',
          context_type: 'hackathon',
          context_id: 1,
        },
      },
      { path: '/quest/teams/invite', body: { user: 'nobody' } },
      { path: '/quest/teams/invite', body: { user: 'asha@ist.edu.in' } },
      { path: '/quest/teams/lock', body: {} },
      {
        path: '/quest/hackathons/register',
        body: { accept_rules: true, team_id: 77, statement_id: 4 },
      },
    ]);

    // registered: the open round is submitted on the web
    await fireEvent.press(screen.getByTestId('hack.round.1.web'));
    expect(openWebApp).toHaveBeenCalledWith(
      expect.stringMatching(/\/quest\/hackathons$/),
    );
  });

  it('withdraws after confirming', async () => {
    const state = serve({
      registration: { id: 9, status: 'registered', statement_id: 1 },
      register_blockers: [],
      can_withdraw: true,
    });
    await renderWithProviders(<HackathonScreen />);
    expect(await screen.findByTestId('hack.registration')).toHaveTextContent(
      'Your problem: Beat the canteen queue.',
      { exact: false },
    );
    expect(screen.getByTestId('hack.problem.1.chosen')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('hack.withdraw'));
    await fireEvent.press(screen.getByTestId('hack.withdrawDialog.cancel'));
    expect(state.calls).toEqual([]);
    await fireEvent.press(screen.getByTestId('hack.withdraw'));
    await fireEvent.press(screen.getByTestId('hack.withdrawDialog.confirm'));
    expect(await screen.findByTestId('hack.register')).toBeTruthy();
    expect(screen.queryByTestId('hack.registered')).toBeNull();
    expect(state.calls).toEqual([
      { path: '/quest/hackathons/withdraw', body: {} },
    ]);
    expect(toast.success).toHaveBeenCalledWith(
      'You have withdrawn',
      expect.anything(),
    );
  });

  it('shows an error with retry when the hackathon is missing', async () => {
    serve({ slug: 'other' });
    await renderWithProviders(<HackathonScreen />);
    expect(await screen.findByTestId('hack.error')).toBeTruthy();
  });
});
