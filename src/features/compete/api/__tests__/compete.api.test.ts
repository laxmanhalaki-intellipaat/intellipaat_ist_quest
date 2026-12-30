import { http, HttpResponse } from 'msw';
import { sample } from '@services/api/quest/__samples__';
import { server } from '@test/msw/server';
import {
  competeHandlers,
  hackathonServer,
} from '../../__mocks__/compete.samples';
import { competeApi } from '../compete.api';
import {
  durationLabel,
  ordinal,
  toHackathonDetail,
  toHackathonSummary,
} from '../compete.mappers';

describe('compete mappers', () => {
  it('ordinal and duration labels', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 22].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '22nd',
    ]);
    expect(
      durationLabel('2026-12-07T13:30:00+00:00', '2026-12-07T15:00:00+00:00'),
    ).toBe('90 minutes');
    expect(
      durationLabel('2026-12-13T06:30:38+00:00', '2026-12-20T06:30:38+00:00'),
    ).toBe('7 days');
  });
});

describe('competeApi', () => {
  beforeEach(() => server.use(...competeHandlers()));

  it('overview: live contest, open contests and my results from the real samples', async () => {
    const o = await competeApi.getOverview();
    expect(o.live).toMatchObject({ id: '2', solved: 0, total: 2 });
    expect(o.contests.map(c => c.id)).toEqual(['3', '21', '22', '23', '24']);
    expect(o.contests.find(c => c.id === '24')).toMatchObject({
      closed: true,
      note: 'Registration closed',
    });
    expect(o.contests.filter(c => c.closed).map(c => c.id)).toEqual(['24']);
    expect(o.contests[0]).toMatchObject({
      registered: true,
      note: "You're registered",
    });
    expect(o.contests[3].opensLater).toBe(true);
    expect(o.results).toEqual([
      expect.objectContaining({
        contestId: '1',
        rank: '2nd of 4',
        final: true,
      }),
    ]);
  });

  it('team contest: creates a team, invites, then registers with team_id', async () => {
    const calls: { path: string; body: unknown }[] = [];
    const record = (path: string, reply: object) =>
      http.post(`*${path}`, async ({ request }) => {
        calls.push({ path, body: await request.json() });
        return HttpResponse.json(reply);
      });
    server.use(
      record('/quest/teams', {
        id: 9,
        name: 'Null Pointers',
        context_type: 'contest',
        context_id: 22,
      }),
      record('/quest/teams/9/invite', { id: 1, user_id: 17, name: 'Asha' }),
      record('/quest/contests/22/register', { status: 'registered' }),
    );
    await competeApi.register(
      {
        id: '22',
        kind: 'contest',
        title: '',
        format: '',
        when: '',
        note: '',
        capacity: null,
        opensLater: false,
        closed: false,
        registered: false,
      },
      { name: 'Null Pointers', invite: 'asha@ist.edu.in' },
    );
    expect(calls).toEqual([
      {
        path: '/quest/teams',
        body: {
          name: 'Null Pointers',
          context_type: 'contest',
          context_id: 22,
        },
      },
      { path: '/quest/teams/9/invite', body: { user: 'asha@ist.edu.in' } },
      {
        path: '/quest/contests/22/register',
        body: { accept_rules: true, team_id: 9 },
      },
    ]);
  });
});

describe('hackathon mappers (real samples)', () => {
  it('list item: dates, team size, mode, status, decoded summary', () => {
    const [h] = sample('hackathons').items.map(toHackathonSummary);
    expect(h).toMatchObject({
      id: '1',
      slug: 'ist-build-sprint-2027',
      title: 'IST Build Sprint 2027',
      organiser: 'IST Quest team',
      kindLabel: 'IST hackathon',
      teamSize: 'Teams of 2 to 4',
      mode: 'Hybrid',
      dates: '28 to 29 Dec',
      deadline: 'Registration closes Sat, 26 Dec',
      status: { label: 'Registration open', tone: 'success' },
      myRegistration: null,
    });
    expect(h.summary.endsWith('Mentors drop…')).toBe(true);
    expect(h.summary).not.toContain('&hellip;');
  });

  it('detail: overview, statements, rounds, blockers', () => {
    const h = toHackathonDetail(sample('hackathon'));
    expect(h.facts).toEqual(
      expect.arrayContaining([
        { label: 'Mode', value: 'Hybrid' },
        { label: 'Team size', value: 'Teams of 2 to 4' },
        { label: 'Teammates', value: 'Must be from your campus' },
      ]),
    );
    expect(h.intro).toBe(
      '28 to 29 Dec · Teams of 2 to 4 · mentors, certificate and leaderboard are on',
    );
    expect(h.tracks.map(t => t.title)).toEqual([
      'Campus Life',
      'Sustainability',
    ]);
    expect(h.statements.map(s => s.code)).toEqual([
      'CL-01',
      'CL-02',
      'SU-01',
      'OPEN',
    ]);
    const lost = h.statements[1];
    expect(lost).toMatchObject({
      capacityLabel: '0 of 10 teams',
      fill: 0,
      full: false,
      canChoose: true,
      versionNote: 'Version 2 · updated 14 Dec',
      track: 'Campus Life',
    });
    expect(lost.changeNote).toContain('shared-tablet');
    expect(h.statements[3]).toMatchObject({
      capacityLabel: '0 teams · no limit',
      fill: null,
      openInnovation: true,
    });
    expect(h.rounds).toEqual([
      expect.objectContaining({
        title: 'Idea pitch',
        state: 'now',
        statusLabel: 'Open',
        acceptingSubmissions: true,
        detail: 'Opens 11 Dec · Due 26 Dec, 11:59 PM IST',
      }),
      expect.objectContaining({
        title: 'Final build and demo',
        state: 'next',
        acceptingSubmissions: false,
      }),
    ]);
    expect(h.stages.map(s => [s.title, s.state])).toEqual([
      ['Register', 'now'],
      ['Idea pitch', 'now'],
      ['Final build and demo', 'next'],
    ]);
    expect(h).toMatchObject({
      team: null,
      registered: false,
      canRegister: false,
      needsTeam: true,
      blockers: [
        { code: 'team_required', message: 'Form a team of 2–4 first.' },
      ],
    });
  });

  it('detail: award places, and a locked round is closed once it has opened', () => {
    const base = sample('hackathon');
    const h = toHackathonDetail({
      ...base,
      server_time: '2026-12-27T06:00:00+00:00',
      rounds: base.rounds.map(r => ({ ...r, status: 'locked' })),
      awards: [
        { id: 1, title: 'Best design', position: 2 },
        { id: 2, title: 'Participation', position: null },
      ],
    });
    expect(h.awards).toEqual([
      { title: 'Best design', detail: '2nd place' },
      { title: 'Participation', detail: '' },
    ]);
    // round 2 opens on 28 Dec
    expect(h.rounds.map(r => r.statusLabel)).toEqual(['Closed', 'Coming up']);
  });

  it('register sends accept_rules with the team and statement', async () => {
    const { state, handlers } = hackathonServer();
    server.use(...handlers);
    await competeApi.registerHackathon('ist-build-sprint-2027', {
      teamId: 77,
      statementId: 4,
    });
    expect(state.calls).toEqual([
      {
        path: '/quest/hackathons/register',
        body: { accept_rules: true, team_id: 77, statement_id: 4 },
      },
    ]);
  });
});
