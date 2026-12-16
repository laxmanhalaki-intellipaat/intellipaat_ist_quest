import {
  parseServerDate,
  toIst,
  type QuestAssignmentDto,
  type QuestContestDto,
  type QuestSubmissionDto,
} from '@services/api/quest';
import { initials } from '@utils/string';
import type {
  ComingUpItem,
  ContinueItem,
  MentorNote,
  PlanStep,
  SkillSummary,
  Streak,
  TodayDashboard,
  WeeklyGoal,
} from '../models/today.types';
import type { TodaySourcesDto } from './today.dto';

/** Skill level names, L1 – L6 (prototype `LV`); the API sends its own labels. */
export const LEVEL_NAMES = [
  'Foundation',
  'Practitioner',
  'Intermediate',
  'Advanced',
  'Expert',
  'Mastery',
] as const;

export const levelName = (level: number): string | null =>
  level >= 1 && level <= LEVEL_NAMES.length ? LEVEL_NAMES[level - 1] : null;

const ms = (iso: string | null | undefined) => parseServerDate(iso) ?? 0;

/** "just now" · "25 min ago" · "2 h ago" · "3 days ago" */
export function ago(iso: string, now: number): string {
  const min = Math.max(0, Math.round((now - ms(iso)) / 60000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? 's' : ''} ago`;
}

const nextProblem = (a: QuestAssignmentDto) =>
  a.problems.find(p => !p.solved_here) ?? a.problems[0];

/** "1 day" / "4 days" (web `lt`). */
const plural = (n: number, word: string) =>
  `${n} ${n === 1 ? word : `${word}s`}`;

/** Hours from now until `iso` (Infinity when there is no date). */
const hoursUntil = (iso: string | null | undefined, now: number) =>
  iso ? (ms(iso) - now) / 36e5 : Infinity;

/** "14 Dec 2026, 11:59 pm" in India time (web `B`). */
const dateTime = (iso: string) => toIst(iso).format('D MMM YYYY, h:mm a');

/**
 * "Your plan for today": the web app's rules (Today page, `DC`), so both apps
 * show the same steps. The API has no plan; it is built from GET /quest/home:
 * 1. keep the streak (always), 2. each open daily quest (up to 2),
 * 3. each assignment (up to 3). Server state decides `done`.
 */
export function toPlan(src: TodaySourcesDto, now: number): PlanStep[] {
  const { home } = src;
  const plan: PlanStep[] = [];

  const s = home.streak;
  plan.push({
    id: 'streak',
    icon: 'flame',
    title: 'Keep your streak going',
    description: s.qualified_today
      ? 'Today already counts. Nice work.'
      : "Solve 1 problem or finish today's daily quest. An accepted answer counts; test runs do not.",
    tags: [{ label: `${plural(s.current, 'day')} streak`, tone: 'or' }],
    done: s.qualified_today,
    action: { label: 'Start', target: { kind: 'practice' } },
  });

  const quests = home.mini_quests
    .filter(
      q => q.window === 'open' && !['missed', 'expired'].includes(q.state),
    )
    .slice(0, 2);
  for (const q of quests) {
    // the open quest's problems are fetched (GET /quest/mini-quests/{id})
    const problems =
      src.openQuest?.id === q.id ? src.openQuest.problems ?? [] : [];
    const next = problems.find(p => !p.solved) ?? problems[0];
    plan.push({
      id: `quest-${q.id}`,
      icon: 'flame',
      title: `Finish the daily quest: ${q.title}`,
      description:
        q.description ??
        (q.is_mandatory
          ? 'Required for your class.'
          : 'Optional practice set.'),
      tags: [
        { label: `${q.items_done} of ${q.items_total} done`, tone: 'plain' },
        {
          label: `Closes ${dateTime(q.closes_at)}`,
          tone: hoursUntil(q.closes_at, now) < 24 ? 'or' : 'plain',
        },
      ],
      done: q.state === 'completed',
      action: {
        label: 'Open quest',
        target: next
          ? {
              kind: 'quest',
              questId: String(q.id),
              problemId: String(next.problem_id),
            }
          : { kind: 'practice' },
      },
    });
  }

  for (const a of home.assignments.slice(0, 3)) {
    const due = a.progress?.extended_due_at ?? a.due_at;
    const p = nextProblem(a);
    plan.push({
      id: `assignment-${a.id}`,
      icon: 'calendar',
      title: `Finish your assigned problems: ${a.title}`,
      description: a.instructions
        ? a.instructions.split('\n')[0]
        : 'Set by your mentor.',
      tags: [
        {
          label: `${a.progress?.solved ?? 0} of ${
            a.progress?.total ?? a.problems.length
          } solved`,
          tone: 'plain',
        },
        // web: orange either way (warning under 48 h, brand otherwise)
        {
          label: due ? `Due ${toIst(due).format('dddd')}` : 'No due date',
          tone: 'or',
        },
      ],
      done: a.progress?.status === 'completed',
      action: {
        label: 'Open problems',
        target: p
          ? {
              kind: 'problem',
              problemId: String(p.problem_id),
              assignmentId: String(a.id),
            }
          : { kind: 'practice' },
      },
    });
  }
  return plan;
}

/** Mon … Sun of the current week from the streak calendar. */
export function toStreak(src: TodaySourcesDto): Streak {
  const s = src.home.streak;
  const today = toIst(`${s.today}T12:00:00+05:30`);
  const todayIndex = (today.day() + 6) % 7;
  const monday = today.subtract(todayIndex, 'day');
  const byDate = new Map(s.calendar.map(d => [d.date, d.state]));
  return {
    days: s.current,
    best: s.longest,
    week: Array.from({ length: 7 }, (_, i) => {
      const date = monday.add(i, 'day').format('YYYY-MM-DD');
      if (date === s.today) return s.qualified_today;
      return byDate.get(date) === 'qualified';
    }),
    todayIndex,
    // a day ends at midnight India time
    deadline: '11:59 PM',
  };
}

/**
 * GET /quest/home → `weekly_goal`: problems first solved this ISO week
 * against the Quest setting (default 5). Null (staff set it to 0) hides the card.
 */
export function toWeeklyGoal(src: TodaySourcesDto): WeeklyGoal | null {
  const g = src.home.weekly_goal;
  if (!g || g.target <= 0) return null;
  return { done: g.done, target: g.target, note: g.note };
}

/** The latest problem tried without an accepted answer since. */
export function toContinue(
  submissions: QuestSubmissionDto[],
  runtimeLabel: (code: string) => string = c => c,
): ContinueItem | null {
  const solved = new Set(
    submissions.filter(s => s.verdict === 'accepted').map(s => s.problem_id),
  );
  const last = submissions.find(
    s => s.status === 'judged' && !solved.has(s.problem_id),
  );
  if (!last) return null;
  return {
    problemId: String(last.problem_id),
    title: last.title,
    subtitle: `${runtimeLabel(last.runtime)} · ${last.tests_passed ?? 0} of ${
      last.tests_total ?? 0
    } tests passed`,
  };
}

const RUNTIME: Record<string, string> = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  python: 'Python',
  javascript: 'JavaScript',
  sql: 'SQL',
};

export function toSkills(src: TodaySourcesDto): SkillSummary[] {
  return src.skills
    .filter(s => !s.exempt)
    .map(s => {
      const label =
        s.levels.find(l => l.level_no === s.current_level)?.label ??
        levelName(s.current_level);
      const goal = s.target_level ?? s.current_level;
      const f = s.focus;
      const open = f?.steps.find(st => st.mandatory && !st.met);
      const next =
        s.current_level >= goal
          ? f
            ? `Goal reached. Try L${f.level_no} ${f.label} when ready`
            : 'Goal reached'
          : open
          ? open.title
          : f
          ? `Work towards L${f.level_no} ${f.label}`
          : '';
      return {
        id: String(s.id),
        name: s.title,
        level: s.current_level,
        goal,
        levelName: s.current_level ? label : null,
        next,
      };
    });
}

function contestItem(c: QuestContestDto, now: number): ComingUpItem | null {
  const live = c.phase === 'running' || c.phase === 'frozen';
  const registered = c.registration?.status === 'registered';
  if (!live && ms(c.starts_at) < now) return null;
  const start = toIst(c.starts_at);
  const end = toIst(c.ends_at);
  const leftMin = Math.max(0, Math.round((ms(c.ends_at) - now) / 60000));
  const left =
    leftMin >= 60 * 24
      ? `ends ${end.format('ddd, D MMM')}`
      : `${Math.floor(leftMin / 60)}h ${leftMin % 60}m left`;
  return {
    id: `contest-${c.id}`,
    dayLabel: live ? 'Now' : start.format('ddd'),
    dateLabel: live ? 'LIVE' : start.format('D'),
    live,
    title: c.title,
    subtitle: live
      ? `${registered ? 'You are registered' : 'Running'} · ${left}`
      : `${start.format('h:mm A')} · ${
          registered
            ? 'Registered'
            : c.can_register
            ? 'Registration open'
            : c.participation
        }`,
    action: {
      label: live
        ? registered
          ? 'Join now'
          : 'Open'
        : registered
        ? 'Details'
        : 'Register',
      primary: live,
      target: { kind: 'contestRoom', contestId: String(c.id) },
    },
  };
}

/** Contests, assignment deadlines and assessments, soonest first; the web shows the first 5. */
const COMING_UP_LIMIT = 5;

export function toComingUp(src: TodaySourcesDto, now: number): ComingUpItem[] {
  const items: { at: number; item: ComingUpItem }[] = [];
  src.home.contests.forEach(c => {
    const item = contestItem(c, now);
    if (item) items.push({ at: item.live ? 0 : ms(c.starts_at), item });
  });
  src.home.assignments
    .filter(a => a.progress.status !== 'completed')
    .forEach(a => {
      const dueIso = a.progress.extended_due_at ?? a.due_at;
      if (ms(dueIso) < now) return;
      const due = toIst(dueIso);
      const p = nextProblem(a);
      items.push({
        at: ms(dueIso),
        item: {
          id: `assignment-${a.id}`,
          dayLabel: due.format('ddd'),
          dateLabel: due.format('D'),
          live: false,
          title: `${a.title} due`,
          subtitle: `${a.progress.solved} of ${
            a.progress.total
          } solved · ${due.format('h:mm A')}`,
          action: {
            label: 'Open',
            primary: false,
            target: p
              ? {
                  kind: 'problem',
                  problemId: String(p.problem_id),
                  assignmentId: String(a.id),
                }
              : { kind: 'practice' },
          },
        },
      });
    });
  src.assessments
    .filter(x => (x.window === 'open' && !x.done) || x.window === 'upcoming')
    .forEach(x => {
      const open = x.window === 'open';
      const at = toIst(open ? x.closes_at : x.opens_at);
      items.push({
        at: ms(open ? x.closes_at : x.opens_at),
        item: {
          id: `assessment-${x.id}`,
          dayLabel: at.format('ddd'),
          dateLabel: at.format('D'),
          live: false,
          title: x.title,
          subtitle: open
            ? `Open now · ${x.duration_minutes} min · closes ${at.format(
                'h:mm A',
              )}`
            : `Opens ${at.format('h:mm A')} · ${x.duration_minutes} min`,
          action: {
            label: open ? 'Start' : 'Details',
            primary: false,
            target: { kind: 'assessments' },
          },
        },
      });
    });
  return items
    .sort((a, b) => a.at - b.at)
    .slice(0, COMING_UP_LIMIT)
    .map(x => x.item);
}

/** The newest unread mentor reply (GET /quest/mentor questions). */
export function toMentorNote(
  src: TodaySourcesDto,
  now: number,
): MentorNote | null {
  const q = src.mentor?.questions.find(x => x.unread && x.last && !x.last.mine);
  if (!q || !q.last) return null;
  return {
    id: String(q.id),
    mentorName: q.last.author,
    mentorInitials: initials(q.last.author),
    ago: ago(q.last.at, now),
    topic: q.subject,
    text: q.last.body,
    read: false,
    problemId: null,
  };
}

export function toTodayDashboard(src: TodaySourcesDto): TodayDashboard {
  const now = parseServerDate(src.home.server_time) ?? Date.now();
  const user = src.me?.user;
  const firstName =
    user?.first_name?.trim() ||
    user?.display_name?.trim().split(/\s+/)[0] ||
    '';
  // web: first + last name, else the display name ("Welcome Test")
  const fullName =
    [user?.first_name, user?.last_name]
      .map(n => n?.trim())
      .filter(Boolean)
      .join(' ') ||
    user?.display_name?.trim() ||
    '';
  return {
    dateLabel: toIst(now).format('dddd, D MMMM'),
    firstName,
    fullName,
    plan: toPlan(src, now),
    streak: toStreak(src),
    weeklyGoal: toWeeklyGoal(src),
    continueItem: toContinue(src.submissions, c => RUNTIME[c] ?? c),
    skills: toSkills(src),
    comingUp: toComingUp(src, now),
    mentorNote: toMentorNote(src, now),
  };
}

/** "0 of 3 done", or the web's all-done line. */
export function planSummary(plan: PlanStep[]): string {
  const done = plan.filter(s => s.done).length;
  if (done === plan.length) {
    return 'All done for today. Come back tomorrow, or keep practising.';
  }
  return `${done} of ${plan.length} done`;
}
