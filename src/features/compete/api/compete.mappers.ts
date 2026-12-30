import {
  parseServerDate,
  toIst,
  type QuestContestAnalysisDto,
  type QuestContestDto,
  type QuestHackathonDetailDto,
  type QuestHackathonDto,
  type QuestIcpcDto,
  type QuestScoreboardDto,
  type QuestTeamDto,
  type QuestTeamInviteDto,
} from '@services/api/quest';
import { decodeHtmlEntities, htmlToText } from '@utils/string';
import type {
  CompeteOverview,
  Contest,
  ContestResult,
  ContestRoom,
  Hackathon,
  HackathonSummary,
  HackRound,
  HackStage,
  HackStatement,
  HackTeam,
  LiveContest,
  MyResultRow,
  MyTeam,
  MyTeams,
  RoomProblem,
  StandingCell,
  StandingRow,
  TeamInvite,
} from '../models/compete.types';

const LIVE_PHASES = ['running', 'frozen'];
const DONE_PHASES = ['ended', 'final', 'cancelled'];

/** 1 → "1st", 22 → "22nd", 13 → "13th" */
export function ordinal(n: number): string {
  const s = n % 100;
  if (s >= 11 && s <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/** Whole seconds from the server clock to `iso` (never negative). */
export function secondsUntil(iso: string | null, serverTime: string): number {
  const to = parseServerDate(iso);
  const now = parseServerDate(serverTime) ?? Date.now();
  if (to == null) return 0;
  return Math.max(0, Math.round((to - now) / 1000));
}

/** 90 → "90 minutes", 120 → "2 hours", 7 days → "7 days" */
export function durationLabel(startIso: string, endIso: string): string {
  const start = parseServerDate(startIso);
  const end = parseServerDate(endIso);
  if (start == null || end == null || end <= start) return '';
  const minutes = Math.round((end - start) / 60000);
  if (minutes >= 2 * 24 * 60) return `${Math.round(minutes / 1440)} days`;
  if (minutes >= 120 && minutes % 60 === 0) return `${minutes / 60} hours`;
  if (minutes === 60) return '1 hour';
  return `${minutes} minutes`;
}

const isTeam = (c: QuestContestDto) => c.participation === 'team';
const isRegistered = (c: QuestContestDto) =>
  c.registration?.status === 'registered';

/** "Solo · 90 minutes · 2 problems" / "Teams of 1 to 3 · 7 days" */
export function contestFormat(c: QuestContestDto): string {
  const who = isTeam(c) ? `Teams of ${c.team_min} to ${c.team_max}` : 'Solo';
  const n = c.problems?.length ?? 0;
  return [
    who,
    durationLabel(c.starts_at, c.ends_at),
    n ? `${n} problem${n === 1 ? '' : 's'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Registration is over: the phase says so, or the close time has passed. */
export function registrationClosed(c: QuestContestDto): boolean {
  if (isRegistered(c)) return false;
  if (['registration_closed', ...LIVE_PHASES, ...DONE_PHASES].includes(c.phase))
    return true;
  return (
    !!c.registration_closes_at &&
    secondsUntil(c.registration_closes_at, c.server_time) === 0
  );
}

function registrationNote(c: QuestContestDto, opensLater: boolean): string {
  if (isRegistered(c)) return "You're registered";
  if (registrationClosed(c)) return 'Registration closed';
  if (opensLater && c.registration_opens_at)
    return `Registration opens ${toIst(c.registration_opens_at).format(
      'D MMM',
    )}`;
  if (c.capacity != null && c.registered_count >= c.capacity)
    return c.allow_waitlist ? 'Full · waitlist open' : 'Full';
  if (c.capacity != null)
    return `${c.capacity - c.registered_count} spots left`;
  if (c.registration_closes_at)
    return `Registration closes ${toIst(c.registration_closes_at).format(
      'ddd, D MMM',
    )}`;
  return `${c.registered_count} registered`;
}

export function toContest(c: QuestContestDto): Contest {
  const opensLater =
    secondsUntil(c.registration_opens_at, c.server_time) > 0 &&
    !isRegistered(c);
  return {
    id: String(c.id),
    kind: 'contest',
    title: c.title,
    format: contestFormat(c),
    when: `${toIst(c.starts_at).format('ddd, D MMM · h:mm A')} IST`,
    note: registrationNote(c, opensLater),
    capacity:
      c.capacity != null
        ? { taken: c.registered_count, total: c.capacity }
        : null,
    opensLater,
    closed: registrationClosed(c),
    registered: isRegistered(c),
  };
}

function teamOf(
  c: QuestContestDto,
  teams: QuestTeamDto[],
): QuestTeamDto | undefined {
  const tid = c.registration?.team_id;
  return tid != null ? teams.find(t => t.id === tid) : undefined;
}

export function toLive(c: QuestContestDto, teams: QuestTeamDto[]): LiveContest {
  const problems = c.problems ?? [];
  return {
    id: String(c.id),
    title: c.title,
    team: teamOf(c, teams)?.name ?? 'Solo',
    solved: problems.filter(p => p.mine?.solved).length,
    total: problems.length,
    secondsLeft: secondsUntil(c.ends_at, c.server_time),
  };
}

export function toResultRow(
  c: QuestContestDto,
  icpc: QuestIcpcDto | null,
): MyResultRow {
  const mine = icpc?.contests.find(x => x.id === c.id);
  const final = mine?.final ?? c.phase === 'final';
  return {
    contestId: String(c.id),
    title: c.title,
    meta: `${toIst(c.starts_at).format('D MMM')} · ${
      isTeam(c) ? 'Team' : 'Solo'
    }`,
    rank:
      mine?.rank != null
        ? `${ordinal(mine.rank)} of ${c.registered_count}`
        : '—',
    final,
    status: final ? 'Final · added to Passport' : 'Results not final yet',
  };
}

/**
 * Contests tab: the first registered contest that is running is "Happening
 * now"; contests not ended yet are "Open for registration"; ended contests
 * the student took part in are My results (rank from /quest/icpc).
 */
export function toOverview(args: {
  upcoming: QuestContestDto[];
  past: QuestContestDto[];
  live: QuestContestDto | null;
  hackathons: QuestHackathonDto[];
  teams: QuestTeamDto[];
  icpc: QuestIcpcDto | null;
}): CompeteOverview {
  const seen = new Set<number>();
  const all = [...args.upcoming, ...args.past].filter(c =>
    seen.has(c.id) ? false : (seen.add(c.id), true),
  );
  const liveId = args.live?.id;
  return {
    live: args.live ? toLive(args.live, args.teams) : null,
    contests: all
      .filter(c => c.id !== liveId && !DONE_PHASES.includes(c.phase))
      .map(toContest),
    hackathons: args.hackathons.map(toHackathonSummary),
    results: all
      .filter(c => DONE_PHASES.includes(c.phase) && c.phase !== 'cancelled')
      .filter(c => isRegistered(c))
      .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
      .map(c => toResultRow(c, args.icpc)),
    teamContests: all
      .filter(c => isTeam(c) && !isRegistered(c) && !registrationClosed(c))
      .map(c => ({
        id: c.id,
        title: c.title,
        teamSize: teamSizeLabel(c.team_min, c.team_max),
      })),
    contextTitles: Object.fromEntries([
      ...all.map(c => [`contest:${c.id}`, c.title]),
      ...args.hackathons.map(h => [
        `hackathon:${h.id}`,
        decodeHtmlEntities(h.title),
      ]),
    ]),
  };
}

/** The contest to show as "Happening now", or undefined. */
export const pickLive = (contests: QuestContestDto[]) =>
  contests.find(c => LIVE_PHASES.includes(c.phase) && isRegistered(c));

// ─── Room ───────────────────────────────────────────────────────────────────

const tries = (n: number) => `${n} wrong ${n === 1 ? 'try' : 'tries'}`;

function toRoomProblem(
  p: NonNullable<QuestContestDto['problems']>[number],
): RoomProblem {
  const mine = p.mine;
  if (mine?.solved) {
    return {
      letter: p.label,
      problemId: String(p.problem_id),
      title: p.title,
      state: 'solved',
      detail: [
        mine.minute != null ? `Solved at ${mine.minute} min` : 'Solved',
        mine.attempts > 0 ? tries(mine.attempts) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }
  if (mine && mine.attempts > 0) {
    return {
      letter: p.label,
      problemId: String(p.problem_id),
      title: p.title,
      state: 'tried',
      detail: `${tries(mine.attempts)} · keep going`,
    };
  }
  return {
    letter: p.label,
    problemId: String(p.problem_id),
    title: p.title,
    state: 'new',
    detail: mine ? 'Not solved yet' : 'Not opened',
  };
}

function toCell(
  p: QuestScoreboardDto['rows'][number]['problems'][number],
): StandingCell {
  if (p.solved)
    return { kind: 'solved', minute: p.minute ?? 0, wrongTries: p.attempts };
  if (p.pending > 0) return { kind: 'pending', count: p.pending };
  if (p.attempts > 0) return { kind: 'failed', tries: p.attempts };
  return { kind: 'none' };
}

export function toStandings(
  board: QuestScoreboardDto | null,
  me: string | null,
): StandingRow[] {
  if (!board) return [];
  return board.rows.map(r => ({
    rank: r.rank,
    team: r.name,
    solved: r.solved,
    time: r.penalty,
    isYou: me != null && r.participant_key === me,
    cells: board.labels.map(label => {
      const cell = r.problems.find(p => p.label === label);
      return cell ? toCell(cell) : { kind: 'none' };
    }),
  }));
}

export function toRoom(
  c: QuestContestDto,
  board: QuestScoreboardDto | null,
  teams: QuestTeamDto[],
): ContestRoom {
  const team = teamOf(c, teams);
  const freezeLeft =
    c.freeze_at != null
      ? Math.round(
          ((parseServerDate(c.ends_at) ?? 0) -
            (parseServerDate(c.freeze_at) ?? 0)) /
            60000,
        )
      : null;
  const icpc = c.scoring === 'icpc';
  return {
    id: String(c.id),
    title: c.title,
    team: team?.name ?? 'Solo',
    members: (team?.members ?? []).map(m => m.name),
    secondsLeft: secondsUntil(c.ends_at, c.server_time),
    ruleSummary: icpc
      ? `Fewer wrong tries means a better rank. Each wrong try adds ${c.penalty_minutes} minutes.`
      : 'Each test you pass adds points.',
    rule:
      c.rules_text?.trim() ||
      (icpc
        ? `Ranked by problems solved, then by total time. Time for a solved problem is when you solved it plus ${c.penalty_minutes} minutes for each wrong try before that.`
        : 'Ranked by total points.'),
    problems: (c.problems ?? []).map(toRoomProblem),
    scoreboardPaused: !!board?.frozen,
    standings: toStandings(board, c.registration?.participant_key ?? null),
    freezeNote:
      freezeLeft != null
        ? `Frozen at ${freezeLeft} min left · results stay provisional until reviewed`
        : 'Results stay provisional until reviewed',
  };
}

// ─── Results ────────────────────────────────────────────────────────────────

const capital = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function toResult(
  c: QuestContestDto,
  a: QuestContestAnalysisDto,
  teams: QuestTeamDto[],
): ContestResult {
  const team = teamOf(c, teams);
  const r = a.result;
  const final = (r?.state ?? a.phase) === 'final';
  const total = c.registered_count;
  const who = team ? 'Your team' : 'You';
  const problems = a.problems.map(p => ({
    title: p.title,
    topic: capital(p.difficulty),
    max: 1,
    got: p.history.some(h => h.verdict === 'accepted') ? 1 : 0,
  }));
  const ended = toIst(c.ends_at).format('D MMM');
  return {
    contestId: String(c.id),
    headline:
      r?.rank != null
        ? `${who} placed ${ordinal(r.rank)} of ${total}`
        : 'Your result is being prepared',
    subtitle: [
      c.title,
      toIst(c.starts_at).format('D MMMM'),
      team ? team.name : 'solo',
    ].join(' · '),
    final,
    stats: r
      ? [
          {
            value: `${r.solved} of ${problems.length}`,
            label: `Problems solved · ${r.penalty} min`,
          },
          ...(r.rank != null && total > 0
            ? [
                {
                  value: `Top ${Math.max(
                    1,
                    Math.ceil((r.rank / total) * 100),
                  )}%`,
                  label: team ? 'Of all teams' : 'Of all students',
                },
              ]
            : []),
        ]
      : [],
    problems,
    weakNote: (() => {
      const missed = problems.filter(p => p.got < p.max).map(p => p.title);
      if (!missed.length) return null;
      return `${missed.slice(0, 2).join(' and ')} cost you the most points.`;
    })(),
    timeline: [
      { title: 'Contest ended', detail: ended, state: 'done' },
      {
        title: 'Results published',
        detail: final ? 'Final' : 'Not final yet',
        state: 'done',
      },
      final
        ? { title: 'Added to your Passport', detail: 'Final', state: 'done' }
        : {
            title: 'Final result in your Passport',
            detail: 'After review',
            state: 'next',
          },
    ],
    // appeals have no API yet: offered only while results are not final
    appealOptions: final
      ? []
      : [...problems.map(p => p.title), 'My overall rank'],
  };
}

// ─── Hackathons ─────────────────────────────────────────────────────────────

/** "28 to 29 Dec" / "30 Dec to 2 Jan" / "28 Dec" */
export function hackDates(h: QuestHackathonDto): string {
  if (!h.starts_at) return '';
  const start = toIst(h.starts_at);
  if (!h.ends_at) return start.format('D MMM');
  const end = toIst(h.ends_at);
  if (start.isSame(end, 'day')) return start.format('D MMM');
  return start.isSame(end, 'month')
    ? `${start.format('D')} to ${end.format('D MMM')}`
    : `${start.format('D MMM')} to ${end.format('D MMM')}`;
}

const MODES: Record<string, string> = {
  online: 'Online',
  offline: 'In person',
  hybrid: 'Hybrid',
};
export const modeLabel = (mode: string) =>
  MODES[mode] ?? capital(mode.replace(/_/g, ' '));

/** "Solo" / "Teams of 3" / "Teams of 2 to 4" */
export function teamSizeLabel(min: number, max: number): string {
  if (max <= 1) return 'Solo';
  if (min === max) return `Teams of ${max}`;
  return min <= 1
    ? `Solo or teams of up to ${max}`
    : `Teams of ${min} to ${max}`;
}

const STATUSES: Record<string, HackathonSummary['status']> = {
  registration_open: { label: 'Registration open', tone: 'success' },
  published: { label: 'Coming soon', tone: 'neutral' },
  upcoming: { label: 'Coming soon', tone: 'neutral' },
  registration_closed: { label: 'Registration closed', tone: 'neutral' },
  running: { label: 'Happening now', tone: 'primary' },
  judging: { label: 'Judging', tone: 'secondary' },
  results_published: { label: 'Results out', tone: 'secondary' },
  completed: { label: 'Finished', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};
export const hackStatus = (status: string): HackathonSummary['status'] =>
  STATUSES[status] ?? {
    label: capital(String(status).replace(/_/g, ' ')),
    tone: 'neutral',
  };

const REG_LABELS: Record<string, string> = {
  registered: 'Registered',
  waitlisted: 'On the waitlist',
  pending: 'Waiting for approval',
};
const isHackRegistered = (h: QuestHackathonDto) =>
  !!h.registration &&
  !['withdrawn', 'cancelled', 'rejected'].includes(h.registration.status);

function registrationLine(h: QuestHackathonDto): string {
  if (h.status === 'registration_open' && h.registration_closes_at)
    return `Registration closes ${toIst(h.registration_closes_at).format(
      'ddd, D MMM',
    )}`;
  if (['published', 'upcoming'].includes(h.status) && h.registration_opens_at)
    return `Registration opens ${toIst(h.registration_opens_at).format(
      'ddd, D MMM',
    )}`;
  return '';
}

/** "A 30-hour build sprint…" from "…drop&hellip;" (entities and tags gone). */
const plain = (text: string | null | undefined) => htmlToText(text).trim();

export function toHackathonSummary(h: QuestHackathonDto): HackathonSummary {
  return {
    id: String(h.id),
    slug: h.slug,
    title: decodeHtmlEntities(h.title),
    organiser: h.organiser,
    summary: plain(h.summary),
    kindLabel: h.origin === 'external' ? 'External hackathon' : 'IST hackathon',
    teamSize: teamSizeLabel(h.team_min, h.team_max),
    mode: modeLabel(h.mode),
    dates: hackDates(h),
    deadline: registrationLine(h),
    status: hackStatus(h.status),
    myRegistration: isHackRegistered(h)
      ? REG_LABELS[h.registration!.status] ??
        capital(h.registration!.status.replace(/_/g, ' '))
      : null,
  };
}

type Detail = QuestHackathonDetailDto;

const dueLabel = (iso: string) => `${toIst(iso).format('D MMM, h:mm A')} IST`;

const ROUND_DONE = [
  'locked',
  'closed',
  'judging',
  'results_published',
  'completed',
];

function toRound(r: Detail['rounds'][number], now: number): HackRound {
  // "locked" = no more entries, unless the round is still to open
  const toOpen =
    r.status === 'locked' && (parseServerDate(r.opens_at) ?? 0) > now;
  const state: HackRound['state'] =
    r.status === 'open'
      ? 'now'
      : ROUND_DONE.includes(r.status) && !toOpen
      ? 'done'
      : 'next';
  return {
    id: r.id,
    title: r.title,
    detail: [
      r.opens_at ? `Opens ${toIst(r.opens_at).format('D MMM')}` : '',
      r.deadline_at ? `Due ${dueLabel(r.deadline_at)}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
    statusLabel:
      state === 'now' ? 'Open' : state === 'done' ? 'Closed' : 'Coming up',
    state,
    acceptingSubmissions: r.accepting_submissions,
    submitted: r.my_submission != null,
  };
}

function toStatement(s: Detail['statements'][number]): HackStatement {
  const cap = s.team_capacity;
  return {
    id: s.id,
    code: s.code,
    title: s.title,
    body: plain(s.body),
    track: s.track?.title ?? null,
    openInnovation: s.is_open_innovation,
    resources: s.resources ?? [],
    capacityLabel:
      cap != null
        ? `${s.teams_taken} of ${cap} teams`
        : `${s.teams_taken} ${
            s.teams_taken === 1 ? 'team' : 'teams'
          } · no limit`,
    fill: cap ? Math.min(1, s.teams_taken / cap) : null,
    full: cap != null && s.teams_taken >= cap,
    canChoose: s.can_choose,
    versionNote:
      s.version_no > 1
        ? `Version ${s.version_no} · updated ${toIst(s.updated_at).format(
            'D MMM',
          )}`
        : null,
    changeNote: s.change_note ? plain(s.change_note) : null,
  };
}

function toTeam(
  t: QuestTeamDto,
  size: { team_min: number; team_max: number },
): HackTeam {
  const captain = t.captain_id;
  return {
    id: t.id,
    name: t.name,
    locked: t.status === 'locked',
    isCaptain: !!t.is_captain,
    min: t.min_size ?? size.team_min,
    max: t.max_size ?? size.team_max,
    members: (t.members ?? [])
      .filter(m => !m.status || m.status === 'active')
      .map(m => ({
        id: m.user_id,
        name: m.name,
        captain: m.role === 'captain' || m.user_id === captain,
      })),
    pendingInvites: (t.pending_invites ?? []).map(i => ({
      id: i.id,
      name: i.name,
    })),
  };
}

// ─── Teams tab ──────────────────────────────────────────────────────────────

const CONTEXTS: Record<string, string> = {
  contest: 'Contest',
  icpc: 'ICPC',
  hackathon: 'Hackathon',
  general: 'Practice',
};
const contextName = (type: string) => CONTEXTS[type] ?? capital(type);

export function toMyTeam(t: QuestTeamDto): MyTeam {
  const status = t.status ?? 'forming';
  // the server sends context_id 0 or null for ICPC and practice teams
  const cid = t.context_id || null;
  return {
    ...toTeam(t, { team_min: 1, team_max: t.members?.length ?? 1 }),
    contextKey: cid ? `${t.context_type}:${cid}` : null,
    contextLabel:
      t.context_type === 'contest' && cid
        ? `Contest #${cid}`
        : contextName(t.context_type),
    forming: status === 'forming',
    statusLabel: capital(status.replace(/_/g, ' ')),
  };
}

function toTeamInvite(i: QuestTeamInviteDto): TeamInvite {
  return {
    id: i.id,
    teamName: i.team_name ?? 'A team',
    detail: [
      i.context_type ? contextName(i.context_type) : '',
      i.invited_by ? `from ${i.invited_by}` : '',
      i.expires_at ? `expires ${toIst(i.expires_at).format('D MMM')}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  };
}

export const toMyTeams = (r: {
  teams: QuestTeamDto[];
  invites?: QuestTeamInviteDto[];
}): MyTeams => ({
  teams: r.teams.map(toMyTeam),
  invites: (r.invites ?? []).map(toTeamInvite),
});

/** "mentors, certificate and leaderboard are on", "" when none is. */
function featuresOn(h: Detail): string {
  const on = [
    h.mentor_enabled ? 'mentors' : '',
    h.certificate_enabled ? 'certificate' : '',
    h.leaderboard_enabled ? 'leaderboard' : '',
  ].filter(Boolean);
  if (!on.length) return '';
  const list =
    on.length > 1 ? `${on.slice(0, -1).join(', ')} and ${on.at(-1)}` : on[0];
  return `${list} ${on.length > 1 || on[0] === 'mentors' ? 'are' : 'is'} on`;
}

/** The "How it runs" timeline: registration, then each round. */
function toStages(h: Detail, rounds: HackRound[]): HackStage[] {
  const regOpen = h.status === 'registration_open';
  const regNotYet = ['published', 'upcoming', 'draft'].includes(h.status);
  return [
    {
      title: 'Register',
      detail: h.registration_closes_at
        ? `Until ${toIst(h.registration_closes_at).format('D MMM')}`
        : '',
      state: regOpen ? 'now' : regNotYet ? 'next' : 'done',
    },
    ...rounds.map(r => ({
      title: r.title,
      detail: r.detail.replace(/^Opens /, ''),
      state: r.state,
    })),
  ];
}

const TEAM_BLOCKERS = ['team_required', 'team_size', 'team_not_locked'];

export function toHackathonDetail(h: Detail): Hackathon {
  const now = parseServerDate(h.server_time) ?? Date.now();
  const rounds = [...h.rounds]
    .sort((a, b) => a.ordinal - b.ordinal)
    .map(r => toRound(r, now));
  const summary = toHackathonSummary(h);
  const blockers = h.register_blockers ?? [];
  return {
    id: String(h.id),
    slug: h.slug,
    title: summary.title,
    kindLabel: summary.kindLabel,
    mode: summary.mode,
    intro: [summary.dates, summary.teamSize, featuresOn(h)]
      .filter(Boolean)
      .join(' · '),
    description: plain(h.description) || summary.summary,
    rules: plain(h.rules_text),
    organiser: h.organiser,
    status: summary.status,
    facts: [
      { label: 'Dates', value: summary.dates || 'To be announced' },
      { label: 'Mode', value: modeLabel(h.mode) },
      { label: 'Team size', value: teamSizeLabel(h.team_min, h.team_max) },
      ...(h.team_max > 1
        ? [
            {
              label: 'Teammates',
              value: h.cross_campus_teams
                ? 'Can be from any IST campus'
                : 'Must be from your campus',
            },
          ]
        : []),
      ...(h.registration_closes_at
        ? [
            {
              label: 'Registration closes',
              value: dueLabel(h.registration_closes_at),
            },
          ]
        : []),
      ...(h.organiser ? [{ label: 'Organiser', value: h.organiser }] : []),
    ],
    tracks: [...h.tracks]
      .sort((a, b) => a.ordinal - b.ordinal)
      .map(t => ({
        id: t.id,
        title: t.title,
        description: plain(t.description),
      })),
    statements: h.statements.map(toStatement),
    stages: toStages(h, rounds),
    rounds,
    awards: (h.awards ?? []).map(a => ({
      title: typeof a.title === 'string' && a.title ? a.title : 'Award',
      detail: a.position != null ? `${ordinal(a.position)} place` : '',
    })),
    team: h.my_team ? toTeam(h.my_team, h) : null,
    teamMin: h.team_min,
    teamMax: h.team_max,
    registration: h.registration
      ? {
          status: h.registration.status,
          statementId: h.registration.statement_id ?? null,
        }
      : null,
    registered: isHackRegistered(h),
    canRegister: h.can_register,
    blockers,
    needsTeam:
      h.team_max > 1 &&
      (blockers.some(b => TEAM_BLOCKERS.includes(b.code)) ||
        (!h.my_team && h.team_min > 1)),
    canWithdraw: h.can_withdraw,
  };
}
