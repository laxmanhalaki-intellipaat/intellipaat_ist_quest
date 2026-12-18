import { http, HttpResponse } from 'msw';
import type {
  QuestContestDto,
  QuestHackathonDetailDto,
  QuestHackathonDto,
} from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';

/**
 * Jest: the real /quest/contests sample (2 running + registered, 3 registered,
 * 1 final) plus three contests open for registration, so every card state is
 * covered: 21 open with seats, 22 full with a waitlist, 23 opens later,
 * 24 registration closed.
 */
export function contestVariants(): QuestContestDto[] {
  const base = sample('contests').items;
  const open = base.find(c => c.id === 3)!;
  const fresh = (patch: Partial<QuestContestDto>): QuestContestDto => ({
    ...open,
    registration: null,
    can_register: true,
    problems: [],
    ...patch,
  });
  return [
    ...base,
    fresh({
      id: 21,
      title: 'IST Code Sprint: December',
      capacity: 600,
      registered_count: 412,
    }),
    fresh({
      id: 22,
      title: 'ICPC Practice Cup',
      participation: 'team',
      capacity: 120,
      registered_count: 120,
      allow_waitlist: true,
    }),
    fresh({
      id: 23,
      title: 'SQL Speed Cup',
      registration_opens_at: '2026-12-20T04:30:00+00:00',
      starts_at: '2026-12-22T04:30:00+00:00',
      ends_at: '2026-12-22T05:15:00+00:00',
      can_register: false,
    }),
    fresh({
      id: 24,
      title: 'Graph Theory Blitz',
      phase: 'registration_closed',
      registration_closes_at: '2026-12-13T13:30:00+00:00',
      can_register: false,
    }),
  ];
}

/** The real /quest/hackathons item (IST Build Sprint 2027, teams of 2 to 4). */
export const hackathonDto: QuestHackathonDto = sample('hackathons').items[0];

/** MSW overrides serving contestVariants() and hackathonDto. */
export function competeHandlers() {
  const all = contestVariants();
  return [
    http.get('*/quest/contests', ({ request }) =>
      new URL(request.url).searchParams.get('when') === 'past'
        ? HttpResponse.json(sample('contestsPast'))
        : HttpResponse.json({
            items: all,
            server_time: sample('contests').server_time,
          }),
    ),
    http.get('*/quest/contests/:id', ({ params }) => {
      const id = Number(params.id);
      if (id === 1) return HttpResponse.json(sample('contest'));
      const home = sample('home').contests.find(c => c.id === id);
      const hit = home ?? all.find(c => c.id === id);
      return hit
        ? HttpResponse.json(hit)
        : HttpResponse.json(
            { code: 'qst_not_found', message: 'Contest not found.' },
            { status: 404 },
          );
    }),
    http.get('*/quest/hackathons', () =>
      HttpResponse.json(sample('hackathons')),
    ),
  ];
}

type Detail = QuestHackathonDetailDto;
type Team = NonNullable<Detail['my_team']>;

/**
 * A stateful hackathon server for the hub tests (the shared mock has no
 * invite / lock routes): the real detail sample, then create team → invite
 * (pending) → lock (clears the team blockers, can_register) → register →
 * withdraw. `calls` records each write and its body.
 */
export function hackathonServer(patch: Partial<Detail> = {}) {
  const state: { h: Detail; calls: { path: string; body: unknown }[] } = {
    h: { ...sample('hackathon'), ...patch },
    calls: [],
  };
  const team = () => state.h.my_team as Team;
  const record = async (path: string, request: Request) => {
    const text = await request.text();
    state.calls.push({ path, body: text ? JSON.parse(text) : null });
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  };
  const err = (status: number, code: string, message: string) =>
    HttpResponse.json({ code, message }, { status });
  const handlers = [
    http.get('*/quest/hackathons/:id', ({ params }) =>
      params.id === String(state.h.id) || params.id === state.h.slug
        ? HttpResponse.json(state.h)
        : err(404, 'qst_not_found', 'Hackathon not found.'),
    ),
    http.post('*/quest/teams', async ({ request }) => {
      const body = await record('/quest/teams', request);
      state.h.my_team = {
        id: 77,
        name: String(body.name),
        context_type: 'hackathon',
        context_id: state.h.id,
        captain_id: 16,
        min_size: state.h.team_min,
        max_size: state.h.team_max,
        status: 'forming',
        members: [{ user_id: 16, name: 'Test Student', role: 'captain' }],
        pending_invites: [],
        is_captain: true,
      };
      state.h.register_blockers = [
        { code: 'team_not_locked', message: 'Lock your team to register.' },
      ];
      return HttpResponse.json(state.h.my_team, { status: 201 });
    }),
    http.post('*/quest/teams/:tid/invite', async ({ request }) => {
      const body = await record('/quest/teams/invite', request);
      if (body.user === 'nobody')
        return err(
          404,
          'qst_user_not_found',
          'We could not find that student.',
        );
      const invite = { id: 5, user_id: 17, name: 'Asha Rao' };
      team().pending_invites = [
        ...(team().pending_invites ?? []),
        { ...invite, expires_at: '2026-12-22T00:00:00+00:00' },
      ];
      return HttpResponse.json(invite, { status: 201 });
    }),
    http.post('*/quest/teams/:tid/lock', async ({ request }) => {
      await record('/quest/teams/lock', request);
      // Asha accepted meanwhile
      team().members = [
        ...(team().members ?? []),
        { user_id: 17, name: 'Asha Rao', role: 'member' },
      ];
      team().pending_invites = [];
      team().status = 'locked';
      state.h.register_blockers = [];
      state.h.can_register = true;
      return HttpResponse.json(team());
    }),
    http.post('*/quest/hackathons/:id/register', async ({ request }) => {
      const body = await record('/quest/hackathons/register', request);
      const registration = {
        id: 9,
        status: 'registered',
        team_id: (body.team_id as number) ?? null,
        statement_id: (body.statement_id as number) ?? null,
      };
      state.h.registration = registration;
      state.h.can_register = false;
      state.h.can_withdraw = true;
      return HttpResponse.json(
        { registration, replayed: false },
        { status: 201 },
      );
    }),
    http.post('*/quest/hackathons/:id/withdraw', async ({ request }) => {
      await record('/quest/hackathons/withdraw', request);
      state.h.registration = null;
      state.h.can_withdraw = false;
      state.h.can_register = true;
      return HttpResponse.json({
        ok: true,
        registration: { status: 'withdrawn' },
      });
    }),
  ];
  return { state, handlers };
}
