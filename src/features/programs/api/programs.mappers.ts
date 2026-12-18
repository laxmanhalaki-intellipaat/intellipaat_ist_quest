import dayjs from 'dayjs';
import {
  parseServerDate,
  toIst,
  type GithubStatusDto,
  type QuestIcpcDto,
  type QuestInterviewDto,
  type QuestMentorDto,
  type QuestMentorMessageDto,
  type QuestMentorReviewDto,
  type QuestProgramDetailDto,
  type QuestProgramDto,
  type QuestProgramStageDto,
  type QuestPullRequestDto,
  type QuestWeeklyReportDto,
} from '@services/api/quest';
import { initials } from '@utils/string';
import type {
  ApplyState,
  GithubStatus,
  GsocDashboard,
  IcpcOverview,
  Interview,
  MentorReview,
  Program,
  ProgramDetail,
  ProgramIcon,
  ProgramStatus,
  ProgramTask,
  ProgramTone,
  PullRequest,
  Stage,
  StatusTone,
  TaskColumn,
  WeekItem,
  WeeklyReport,
} from '../models/programs.types';

const WEEK_MS = 7 * 24 * 3600 * 1000;

const LOOK: Record<
  string,
  { subtitle: string; icon: ProgramIcon; tone: ProgramTone }
> = {
  gsoc: { subtitle: 'GSoC preparation', icon: 'git', tone: 'gr' },
  icpc: { subtitle: 'Competitive programming', icon: 'trophy', tone: 'or' },
  hackathon: { subtitle: 'Hackathon cohort', icon: 'code', tone: 'pu' },
};
const lookOf = (kind: string) => LOOK[kind.toLowerCase()] ?? LOOK.hackathon;

const fmt = (iso: string | null | undefined, f = 'ddd, D MMM') =>
  iso ? toIst(iso).format(f) : '';

// ─── Status words ────────────────────────────────────────────────────────────

const HUMAN: Record<string, string> = {
  applications_open: 'Applications open',
  registration_open: 'Registration open',
  results_published: 'Results published',
  in_progress: 'In progress',
  draft: 'Not started',
};

/** "applications_open" → "Applications open" */
export function humanise(status: string | null | undefined): string {
  const s = (status ?? '').trim();
  if (!s) return '';
  const known = HUMAN[s.toLowerCase()];
  if (known) return known;
  const words = s.replace(/[_-]+/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Tag colour for a server status word. */
export function statusTone(status: string | null | undefined): StatusTone {
  const s = (status ?? '').toLowerCase();
  if (
    /selected|enrolled|accepted|approved|merged|verified|reviewed|solved|final|active|done|auto/.test(
      s,
    )
  )
    return 'gr';
  if (/reject|declin|withdr|cancel|late|disputed|closed/.test(s)) return 'rd';
  if (/shortlist|submitted|respond|acknowledg/.test(s)) return 'pu';
  if (/screening|in_progress|running|open|pending|assigned/.test(s))
    return 'or';
  return 'default';
}

/** selected / enrolled → in the program; anything still being decided → screening. */
export function toProgramStatus(
  application: QuestProgramDto['application'],
): ProgramStatus {
  const s = application?.status?.toLowerCase() ?? '';
  if (!s) return null;
  if (/selected|enrolled|accepted|active|approved/.test(s)) return 'enrolled';
  if (/reject|withdraw|declin|cancel/.test(s)) return null;
  return 'screening';
}

/** Weeks in the program and the current week (1-based), from the dates. */
export function programWeeks(
  p: Pick<QuestProgramDto, 'starts_at' | 'ends_at'>,
  serverTime: string,
): { week: number; weeks: number } | null {
  const start = parseServerDate(p.starts_at);
  const end = parseServerDate(p.ends_at);
  if (start == null || end == null || end <= start) return null;
  const now = parseServerDate(serverTime) ?? Date.now();
  const weeks = Math.max(1, Math.round((end - start) / WEEK_MS));
  const week = Math.min(
    weeks,
    Math.max(1, Math.floor((now - start) / WEEK_MS) + 1),
  );
  return { week, weeks };
}

type ApplyWindow = Pick<
  QuestProgramDto,
  'applications_open_at' | 'applications_close_at' | 'starts_at' | 'season'
>;

function startLabel(p: ApplyWindow, serverTime: string): string {
  const now = parseServerDate(serverTime) ?? Date.now();
  const open = parseServerDate(p.applications_open_at);
  const close = parseServerDate(p.applications_close_at);
  const start = parseServerDate(p.starts_at);
  if (open != null && open > now)
    return `Applications open ${fmt(p.applications_open_at)}`;
  if (close != null && close > now)
    return `Apply by ${fmt(p.applications_close_at)}`;
  if (start != null && start > now) return `Starts ${fmt(p.starts_at)}`;
  return `${p.season ? `${p.season} cohort` : 'Cohort'} running`;
}

const NOT_OPEN_YET = ['draft', 'published', 'upcoming', 'scheduled'];

/**
 * Can a student apply right now? "later" before the window opens, "closed"
 * once the close time has passed or the program has moved on (screening,
 * active …); the dates win over the status.
 */
export function applyState(
  p: {
    status: string;
    applications_open_at?: string | null;
    applications_close_at?: string | null;
  },
  serverTime: string | null | undefined,
): ApplyState {
  const now = parseServerDate(serverTime ?? null) ?? Date.now();
  const open = parseServerDate(p.applications_open_at ?? null);
  const close = parseServerDate(p.applications_close_at ?? null);
  if (close != null && close <= now) return 'closed';
  if (open != null && open > now) return 'later';
  if (p.status === 'applications_open') return 'open';
  return NOT_OPEN_YET.includes(p.status) ? 'later' : 'closed';
}

/** Program ids: the program key for the first of its kind ("gsoc"), else "gsoc-7". */
export function toPrograms(
  items: QuestProgramDto[],
  serverTime: string,
): Program[] {
  const used = new Set<string>();
  return items.map(p => {
    const key = p.program.toLowerCase();
    const id = used.has(key) ? `${key}-${p.id}` : key;
    used.add(key);
    const look = lookOf(key);
    const status = toProgramStatus(p.application);
    const w = programWeeks(p, serverTime);
    return {
      id,
      kind: key,
      sourceId: p.id,
      title: p.title,
      subtitle: look.subtitle,
      icon: look.icon,
      tone: look.tone,
      audience: ['student'],
      length: w ? `${w.weeks} weeks` : '',
      hours: p.participation === 'team' ? 'in a team' : 'individual',
      schedule:
        p.starts_at && p.ends_at
          ? `${fmt(p.starts_at, 'D MMM')} to ${fmt(p.ends_at, 'D MMM YYYY')}`
          : '',
      start: startLabel(p, serverTime),
      seats: p.seats_left != null ? `${p.seats_left} seats left` : null,
      outcome: p.summary?.replace(/\.$/, '') ?? '',
      prerequisite: 'Your campus team checks eligibility when you apply',
      status,
      applyState: applyState(p, serverTime),
      applicationLabel: p.application ? humanise(p.application.status) : null,
      week: status === 'enrolled' ? w?.week ?? null : null,
      weeks: status === 'enrolled' ? w?.weeks ?? null : null,
    };
  });
}

/** "1 of 5 milestones done" on the Continue banner. */
export function continueNote(items: QuestProgramDto[]): string {
  const p = items.find(i => toProgramStatus(i.application) === 'enrolled');
  if (!p?.milestones) return '';
  return `${p.milestones.done} of ${p.milestones.total} milestones done`;
}

// ─── Program detail (/quest/programs/{id}) ──────────────────────────────────

/** A stage bar: published / closed → done, open → current, draft → to do. */
export function toStages(stages: QuestProgramStageDto[]): Stage[] {
  return [...stages]
    .sort((a, b) => a.ordinal - b.ordinal)
    .map(s => {
      const st = s.status.toLowerCase();
      return {
        label: s.title,
        note: humanise(s.status),
        state: /published|closed|done|complete/.test(st)
          ? 'done'
          : st === 'open'
          ? 'current'
          : 'todo',
      };
    });
}

/** "14 to 20 Dec", "30 Nov to 6 Dec" (date-only strings, no time zone) */
function weekRange(from: string, to: string): string {
  const a = dayjs(from);
  const b = dayjs(to);
  if (!a.isValid() || !b.isValid()) return '';
  return a.month() === b.month()
    ? `${a.format('D')} to ${b.format('D MMM')}`
    : `${a.format('D MMM')} to ${b.format('D MMM')}`;
}

export function toWeeklyReport(r: QuestWeeklyReportDto): WeeklyReport {
  return {
    id: String(r.id),
    week: r.week,
    label: weekRange(r.week_starts_on, r.week_ends_on),
    done: r.done,
    next: r.next,
    blockers: r.blockers ?? '',
    hours: r.hours,
    status: r.status,
    statusLabel: humanise(r.status),
    tone: statusTone(r.status),
    sent: r.submitted_at ? `Sent ${fmt(r.submitted_at)}` : '',
    canEdit: r.can_edit,
  };
}

const RESPONSE_LABEL: Record<string, string> = {
  acknowledged: 'Acknowledged',
  responded: 'You replied',
  disputed: 'You disputed this review',
};

export function toReview(r: QuestMentorReviewDto): MentorReview {
  const responded = !!r.mentee_response && r.mentee_response !== 'none';
  return {
    id: String(r.id),
    mentor: r.mentor.name,
    rating: r.rating,
    comments: r.comments,
    title: `${humanise(r.target_type)} review · ${fmt(r.created_at, 'D MMM')}`,
    canRespond: r.can_respond && !responded,
    response: responded
      ? {
          label:
            RESPONSE_LABEL[r.mentee_response] ?? humanise(r.mentee_response),
          text: r.mentee_response_text ?? '',
          date: fmt(r.mentee_responded_at, 'D MMM'),
        }
      : null,
  };
}

const VERIFICATION: Record<string, string> = {
  pending: 'Pending check',
  rejected: 'Rejected',
};

export function toPullRequest(pr: QuestPullRequestDto): PullRequest {
  const state = pr.is_draft && pr.state === 'open' ? 'draft' : pr.state;
  return {
    id: String(pr.id),
    title: pr.title,
    ref: `${pr.repo}#${pr.number}`,
    url: pr.url,
    stateLabel: humanise(state),
    tone: state === 'open' ? 'am' : statusTone(state),
    verification: VERIFICATION[pr.verification] ?? null,
    diff:
      pr.additions != null || pr.deletions != null
        ? `+${pr.additions ?? 0} −${pr.deletions ?? 0}`
        : '',
  };
}

export function toProgramDetail(
  d: QuestProgramDetailDto,
  serverTime = d.server_time,
): ProgramDetail {
  const kind = d.program.toLowerCase();
  const now = parseServerDate(serverTime) ?? Date.now();
  const close = parseServerDate(d.applications_close_at);
  const applyNote =
    close != null && close <= now
      ? `Applications closed ${fmt(d.applications_close_at, 'D MMM')}`
      : startLabel(d, serverTime);
  const answers = d.application?.answers ?? {};
  return {
    id: String(d.id),
    kind,
    title: d.title,
    typeLabel: lookOf(kind).subtitle,
    season: d.season ?? '',
    dates:
      d.starts_at && d.ends_at
        ? `${fmt(d.starts_at, 'D MMM YYYY')} to ${fmt(d.ends_at, 'D MMM YYYY')}`
        : '',
    applyNote,
    seats: d.seats_left != null ? `${d.seats_left} seats left` : null,
    statusLabel: humanise(d.status),
    tone: statusTone(d.status),
    description: d.description ?? d.summary ?? '',
    stages: toStages(d.stages ?? []),
    interviewOpen: (d.stages ?? []).some(
      s => s.stage_type === 'interview' && s.status === 'open',
    ),
    questions: d.questions ?? [],
    applyState: applyState(d, serverTime),
    canApply: d.can_apply && applyState(d, serverTime) === 'open',
    application: d.application
      ? {
          statusLabel: humanise(d.application.status),
          tone: statusTone(d.application.status),
          submitted: d.application.submitted_at
            ? `Sent ${fmt(d.application.submitted_at, 'D MMM YYYY')}`
            : '',
          answers: (d.questions ?? [])
            .map((question, i) => ({
              question,
              answer: answers[String(i)] ?? '',
            }))
            .filter(a => a.answer),
        }
      : null,
    isMentee: d.is_mentee,
    mentor: d.mentor
      ? {
          name: d.mentor.name,
          initials: initials(d.mentor.name),
          since: d.mentor.since ? `Since ${fmt(d.mentor.since, 'D MMM')}` : '',
        }
      : null,
    milestones: [...(d.milestones ?? [])]
      .sort((a, b) => (a.due_at ?? '9').localeCompare(b.due_at ?? '9'))
      .map(m => ({
        id: String(m.id),
        title: m.title,
        description: m.description ?? '',
        scope: m.scope === 'cohort' ? 'Whole cohort' : 'Yours',
        statusLabel: humanise(m.status),
        tone: m.status === 'planned' ? 'default' : statusTone(m.status),
        due: m.due_at ? `Due ${fmt(m.due_at)}` : '',
      })),
    canReport: d.can_report,
    reportWeeks: (d.report_weeks ?? []).map(w => ({
      week: w.week,
      label: weekRange(w.week_starts_on, w.week_ends_on),
      due: `Due ${fmt(w.due_at)}`,
      statusLabel: w.status ? humanise(w.status) : null,
      reportId: w.report_id != null ? String(w.report_id) : null,
    })),
    reports: (d.weekly_reports ?? []).map(toWeeklyReport),
    reviews: (d.reviews ?? []).map(toReview),
    canAddPullRequest: d.can_add_pull_request,
    pullRequests: (d.pull_requests ?? []).map(toPullRequest),
  };
}

export function toGithubStatus(g: GithubStatusDto): GithubStatus {
  return {
    configured: g.configured,
    account: g.account?.login ? `@${g.account.login}` : null,
    accountUrl: g.account?.url ?? null,
  };
}

// ─── ICPC interview (/quest/icpc/cohorts/{id}/interview) ────────────────────

export function toInterview(d: QuestInterviewDto): Interview {
  const now = parseServerDate(d.server_time) ?? Date.now();
  const cutoffMs = d.change_cutoff_hours * 3600 * 1000;
  const when = (iso: string) => fmt(iso, 'ddd, D MMM · h:mm A');
  const b = d.my_booking;
  const bookedSlot = b ? b.slot_id ?? b.id : null;
  return {
    title: d.stage?.title ?? 'Coach interview',
    window: d.stage?.closes_at ? `Book by ${fmt(d.stage.closes_at)}` : '',
    blockers: d.blockers.map(x => x.message),
    canBook: d.can_book,
    cutoffHours: d.change_cutoff_hours,
    slots: d.slots
      .filter(s => s.id !== bookedSlot)
      .map(s => ({
        id: s.id,
        time: when(s.starts_at),
        mode: humanise(s.mode ?? ''),
        seats:
          s.seats_left != null
            ? `${s.seats_left} ${s.seats_left === 1 ? 'place' : 'places'} left`
            : '',
        full: s.seats_left === 0,
      })),
    booking: b
      ? {
          slotId: bookedSlot,
          time: when(b.starts_at),
          mode: humanise(b.mode ?? ''),
          meetingUrl: b.meeting_url ?? null,
          location: b.location ?? null,
          canChange:
            (parseServerDate(b.starts_at) ?? Infinity) - now > cutoffMs,
        }
      : null,
  };
}

// ─── ICPC page (/quest/icpc) ────────────────────────────────────────────────

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

export function toIcpcOverview(d: QuestIcpcDto): IcpcOverview {
  const m = d.metrics;
  return {
    isIcpcStudent: d.is_icpc_student,
    stats: [
      { value: String(m.unique_solved), label: 'Problems solved' },
      { value: String(m.by_difficulty?.hard ?? 0), label: 'Hard solved' },
      {
        value: `${Number((m.first_attempt_accuracy ?? 0).toFixed(1))}%`,
        label: 'First-try accuracy',
      },
      { value: String(m.active_days_30), label: 'Active days (30d)' },
    ],
    cohorts: d.cohorts.map(c => {
      const status = c.application?.status ?? c.status;
      return {
        id: String(c.id),
        title: c.title,
        statusLabel: humanise(status),
        tone: statusTone(status),
        season: c.season ?? '',
        closes: c.applications_close_at
          ? `Applications close ${fmt(c.applications_close_at)}`
          : '',
        mentor: c.mentor?.name ?? null,
        stages: [...c.stages]
          .sort((a, b) => a.ordinal - b.ordinal)
          .map(s => s.title)
          .join(' → '),
        applied: !!c.application,
        applyState: applyState(c, null),
        canApply: c.can_apply && applyState(c, null) === 'open',
      };
    }),
    teams: d.teams.map(t => {
      const invites = t.pending_invites?.length ?? 0;
      return {
        id: String(t.id),
        name: t.name,
        line: [
          plural(t.members?.length ?? 0, 'member'),
          humanise(t.status),
          invites ? `${plural(invites, 'invite')} pending` : '',
        ]
          .filter(Boolean)
          .join(' · '),
      };
    }),
    contests: d.contests.map(c => ({
      id: String(c.id),
      title: c.title,
      final: c.final,
      line: c.final
        ? [
            c.rank != null ? `Rank #${c.rank}` : '',
            c.solved != null ? `solved ${c.solved}` : '',
          ]
            .filter(Boolean)
            .join(' · ') || 'Final'
        : humanise(c.phase),
    })),
    upsolve: d.upsolve.map(u => ({
      id: String(u.id),
      title: `${u.contest_title} · ${u.label}`,
      statusLabel: humanise(u.status),
      tone: statusTone(u.status),
      due: u.due_at ? `Due ${fmt(u.due_at)}` : '',
      problemId: String(u.problem_id),
    })),
    official: d.official_competitions.map(o => ({
      id: String(o.id),
      title: o.title,
      line: [o.season, o.stage].filter(Boolean).join(' · '),
      deadline: o.registration_deadline
        ? `Register by ${fmt(o.registration_deadline)}`
        : '',
      url: o.official_url,
    })),
  };
}

// ─── GSoC dashboard (/quest/programs + program detail + /quest/mentor) ─────

type MentorTask = QuestMentorDto['tasks'][number];

const TASK_STATUS: Record<string, string> = {
  assigned: 'To do',
  in_progress: 'In progress',
  submitted: 'In review',
  changes_requested: 'Changes asked',
  approved: 'Approved',
  blocked: 'Blocked',
};
const taskStatusLabel = (s: string) => TASK_STATUS[s] ?? humanise(s);

const TASK_TYPE: Record<string, string> = {
  pull_request: 'Pull request',
  document: 'Document',
  general: 'Task',
};

function taskNote(t: MentorTask): string {
  if (t.status === 'approved' && t.review?.reviewed_at)
    return `Approved ${fmt(t.review.reviewed_at, 'D MMM')}`;
  const due = t.due_at ? `Due ${fmt(t.due_at)}` : '';
  return [taskStatusLabel(t.status), due].filter(Boolean).join(' · ');
}

export function toTaskColumns(tasks: MentorTask[]): TaskColumn[] {
  const col = (title: string, statuses: string[]) => ({
    title,
    tasks: tasks
      .filter(t => statuses.includes(t.status))
      .map(t => ({ id: String(t.id), title: t.title, note: taskNote(t) })),
  });
  return [
    col('To do', ['assigned', 'in_progress', 'changes_requested', 'blocked']),
    col('With your mentor', ['submitted']),
    col('Done', ['approved']),
  ];
}

export function toGsocDashboard(
  program: QuestProgramDto,
  detailDto: QuestProgramDetailDto,
  mentor: QuestMentorDto | null,
  serverTime: string,
): GsocDashboard {
  const detail = toProgramDetail(detailDto, serverTime);
  const w = programWeeks(program, serverTime) ?? { week: 1, weeks: 1 };
  const tasks = (mentor?.tasks ?? []).filter(
    t => t.program === program.program,
  );
  const open = tasks
    .filter(t => t.status !== 'approved')
    .sort((a, b) => (a.due_at ?? '9').localeCompare(b.due_at ?? '9'));
  const now = parseServerDate(serverTime) ?? Date.now();
  const late = open.some(t => (parseServerDate(t.due_at) ?? Infinity) < now);
  const next = open[0];
  const mentorName =
    mentor?.mentor?.name ?? detailDto.mentor?.name ?? program.mentor?.name;
  // the current week is listed first; it needs a report until one is sent
  const week = detailDto.report_weeks[0];
  const reportDue =
    detailDto.can_report && week && week.report_id == null ? week : null;
  const thisWeek: WeekItem[] = [
    ...(reportDue
      ? [
          {
            id: 'report',
            title: 'Submit your weekly report',
            subtitle: `Due ${fmt(reportDue.due_at)}`,
            actionLabel: 'Write report',
            action: 'report' as const,
            taskId: null,
          },
        ]
      : []),
    ...open.slice(0, reportDue ? 2 : 3).map(t => ({
      id: String(t.id),
      title: t.title,
      subtitle: taskNote(t),
      actionLabel: 'Open task',
      action: 'thread' as const,
      taskId: String(t.id),
    })),
  ];
  const lastReview = [...detailDto.reviews].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  )[0];
  return {
    programId: String(program.id),
    cohort: program.title,
    cohortTag: `Week ${w.week} · ${program.season ?? 'cohort'}`,
    week: w.week,
    weeks: w.weeks,
    statusLabel: late ? 'Behind' : 'On track',
    progressNote: reportDue
      ? `Next up: weekly report, due ${fmt(reportDue.due_at)}.`
      : next
      ? `Next up: ${next.title}${
          next.due_at ? `, due ${fmt(next.due_at)}` : ''
        }.`
      : 'No open tasks. Your mentor adds the next one.',
    stats: [
      {
        value: String(
          detailDto.pull_requests.filter(p => p.state === 'merged').length,
        ),
        label: 'PRs merged',
      },
      {
        value: String(tasks.filter(t => t.status === 'approved').length),
        label: 'Tasks done',
      },
      {
        value: lastReview?.rating != null ? `${lastReview.rating}/5` : '—',
        label: 'Last review',
      },
    ],
    thisWeek,
    mentor: {
      name: mentorName ?? 'Not assigned yet',
      initials: mentorName ? initials(mentorName) : '–',
      replyNote: mentorName
        ? 'Your mentor · usually replies within 24 working hours'
        : 'A mentor is assigned soon',
    },
    taskColumns: toTaskColumns(tasks),
    detail,
  };
}

/** A mentor task: its details, the review history and the review comment. */
export function toProgramTask(
  t: MentorTask,
  mentorName: string | null,
  thread: QuestMentorMessageDto[] = [],
): ProgramTask {
  const r = t.review;
  const history: ProgramTask['history'] = [
    { label: 'Assigned', date: '', state: 'done' },
  ];
  if (r?.submitted_at)
    history.push({
      label: 'Submitted for review',
      date: fmt(r.submitted_at, 'D MMM'),
      state: 'done',
    });
  if (r?.reviewed_at)
    history.push({
      label: taskStatusLabel(r.state),
      date: fmt(r.reviewed_at, 'D MMM'),
      state: t.status === 'approved' ? 'done' : 'current',
    });
  const name = mentorName ?? 'Mentor';
  return {
    id: String(t.id),
    title: t.title,
    subtitle: [TASK_TYPE[t.type] ?? 'Task', t.program.toUpperCase()].join(
      ' · ',
    ),
    statusLabel: taskStatusLabel(t.status),
    details: [
      { label: 'Status', value: taskStatusLabel(t.status) },
      { label: 'Type', value: TASK_TYPE[t.type] ?? 'Task' },
      ...(t.due_at ? [{ label: 'Due', value: fmt(t.due_at) }] : []),
      ...(t.blocked_reason
        ? [{ label: 'Blocked', value: t.blocked_reason }]
        : []),
    ],
    history,
    messages: [
      ...(t.description
        ? [
            {
              id: `${t.id}-brief`,
              mine: false,
              name,
              initials: initials(name),
              role: 'Mentor',
              time: '',
              text: t.description,
            },
          ]
        : []),
      ...(r?.comment
        ? [
            {
              id: `${t.id}-review`,
              mine: false,
              name,
              initials: initials(name),
              role: 'Mentor',
              time: r.reviewed_at
                ? fmt(r.reviewed_at, 'ddd, D MMM · h:mm A')
                : '',
              text: r.comment,
            },
          ]
        : []),
      // the task's conversation (GET /quest/mentor/tasks/{id})
      ...thread.map((msg, i) => {
        const who = msg.mine ? 'You' : msg.author || name;
        return {
          id: `${t.id}-m${msg.id ?? i}`,
          mine: msg.mine,
          name: who,
          initials: initials(msg.mine ? msg.author || 'You' : who),
          role: msg.mine ? null : 'Mentor',
          time: fmt(msg.at, 'ddd, D MMM · h:mm A'),
          text: msg.body,
        };
      }),
    ],
  };
}
