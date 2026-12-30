import { errorCode, fromFixture } from '@services/api';
import { questApi, type QuestTeamDto } from '@services/api/quest';
import type {
  CompeteOverview,
  Contest,
  ContestResult,
  ContestRoom,
  Hackathon,
  MyTeams,
  TeamPurpose,
} from '../models/compete.types';
import {
  pickLive,
  toHackathonDetail,
  toMyTeams,
  toOverview,
  toResult,
  toRoom,
} from './compete.mappers';

const teamsOrEmpty = (): Promise<QuestTeamDto[]> =>
  questApi
    .teams()
    .then(r => r.teams)
    .catch(() => []);

/** Compete on the IST Quest API (contests, scoreboard, analysis, teams). */
export const competeApi = {
  /** GET /quest/contests (+ ?when=past), /quest/hackathons, /quest/teams, /quest/icpc (ranks). */
  async getOverview(): Promise<CompeteOverview> {
    const [upcoming, past, hackathons, teams, icpc] = await Promise.all([
      questApi.contests(),
      questApi.contests('past').catch(() => ({ items: [] })),
      questApi.hackathons().catch(() => ({ items: [] })),
      teamsOrEmpty(),
      questApi.icpc().catch(() => null),
    ]);
    const liveItem = pickLive(upcoming.items);
    // the list has no problems: the live card's "2 of 5 solved" needs the detail
    const live = liveItem
      ? await questApi.contest(liveItem.id).catch(() => liveItem)
      : null;
    return toOverview({
      upcoming: upcoming.items,
      past: past.items,
      live,
      hackathons: hackathons.items,
      teams,
      icpc,
    });
  },
  /** GET /quest/contests/{id} + scoreboard (none before the start: 409 qst_not_started). */
  async getRoom(contestId: string): Promise<ContestRoom> {
    const [contest, board, teams] = await Promise.all([
      questApi.contest(contestId),
      questApi.scoreboard(contestId).catch(e => {
        if (errorCode(e) === 'qst_not_started') return null;
        throw e;
      }),
      teamsOrEmpty(),
    ]);
    return toRoom(contest, board, teams);
  },
  /** GET /quest/contests/{id} + /analysis: own result and per-problem history. */
  async getResult(contestId: string): Promise<ContestResult> {
    const [contest, analysis, teams] = await Promise.all([
      questApi.contest(contestId),
      questApi.analysis(contestId),
      teamsOrEmpty(),
    ]);
    return toResult(contest, analysis, teams);
  },
  /** GET /quest/hackathons/{id or slug}: overview, statements, rounds, my team, register blockers. */
  async getHackathon(idOrSlug: string): Promise<Hackathon> {
    return toHackathonDetail(await questApi.hackathon(idOrSlug));
  },
  /** POST /quest/teams { context_type: 'hackathon' }: the student becomes captain. */
  async createHackathonTeam(hackathonId: string, name: string): Promise<void> {
    await questApi.createTeam({
      name: name.trim(),
      context_type: 'hackathon',
      context_id: Number(hackathonId),
    });
  },
  /** POST /quest/teams/{id}/invite { user }: roll number, email or user id. */
  async inviteTeammate(teamId: number, user: string): Promise<void> {
    const u = user.trim();
    await questApi.inviteToTeam(teamId, /^\d+$/.test(u) ? Number(u) : u);
  },
  /** POST /quest/teams/{id}/lock (captain): needed before registering. */
  async lockTeam(teamId: number): Promise<void> {
    await questApi.lockTeam(teamId);
  },
  /** GET /quest/teams: my teams (contest, ICPC, hackathon, practice) and invitations. */
  async getTeams(): Promise<MyTeams> {
    return toMyTeams(await questApi.teams());
  },
  /** POST /quest/teams: the student becomes captain. `contestId` only for a contest team. */
  async createTeam(
    name: string,
    purpose: TeamPurpose,
    contestId?: number,
  ): Promise<void> {
    await questApi.createTeam({
      name: name.trim(),
      context_type: purpose,
      ...(purpose === 'contest' ? { context_id: contestId } : {}),
    });
  },
  /** POST /quest/teams/{id}/leave (only while the team is forming). */
  async leaveTeam(teamId: number): Promise<void> {
    await questApi.leaveTeam(teamId);
  },
  /** POST /quest/team-invites/{id}/accept or /decline */
  async respondInvite(inviteId: number, accept: boolean): Promise<void> {
    await questApi.respondInvite(inviteId, accept);
  },
  /** POST /quest/hackathons/{id}/register { accept_rules, team_id?, statement_id? } */
  async registerHackathon(
    idOrSlug: string,
    opts: { teamId?: number; statementId?: number } = {},
  ): Promise<void> {
    await questApi.registerHackathon(idOrSlug, {
      ...(opts.teamId != null ? { team_id: opts.teamId } : {}),
      ...(opts.statementId != null ? { statement_id: opts.statementId } : {}),
    });
  },
  /** POST /quest/hackathons/{id}/withdraw (only before it starts). */
  async withdrawHackathon(idOrSlug: string): Promise<void> {
    await questApi.withdrawHackathon(idOrSlug);
  },
  /**
   * POST /quest/contests/{id}/register { accept_rules }. Team contests need a
   * team: the student's team for this contest, else a new one (POST
   * /quest/teams) with the invite sent (user id, login or email).
   * Hackathon registration has no API yet.
   */
  async register(
    contest: Contest,
    team?: { name: string; invite?: string },
  ): Promise<void> {
    if (contest.kind === 'hackathon') {
      // No API yet: registering for a hackathon
      return fromFixture(() => undefined, 300);
    }
    const detail = await questApi.contest(contest.id);
    if (detail.participation !== 'team') {
      await questApi.registerContest(contest.id);
      return;
    }
    const teams = await teamsOrEmpty();
    let mine = teams.find(
      t => t.context_type === 'contest' && t.context_id === detail.id,
    );
    if (!mine) {
      mine = await questApi.createTeam({
        name: team?.name.trim() || 'My team',
        context_type: 'contest',
        context_id: detail.id,
      });
    }
    if (team?.invite?.trim()) {
      await questApi.inviteToTeam(mine.id, team.invite.trim());
    }
    await questApi.registerContest(contest.id, mine.id);
  },
  /** POST /quest/contests/{id}/withdraw */
  async withdraw(contestId: string): Promise<void> {
    await questApi.withdrawContest(contestId);
  },
  // No API yet: contest appeals
  sendAppeal: (
    _contestId: string,
    _about: string,
    _text: string,
  ): Promise<void> => fromFixture(() => undefined, 300),
  // No API yet: hackathon referrals to other programs
  requestReferral: (
    _hackathonId: string,
    _key: string,
    _note: string,
  ): Promise<void> => fromFixture(() => undefined, 300),
  // No API yet: claims for hackathons outside IST
  claimOutsideHackathon: (
    _name: string,
    _result: string,
    _proof: string,
  ): Promise<void> => fromFixture(() => undefined, 300),
};
