import {
  parseServerDate,
  toIst,
  type QuestAssignmentDto,
  type QuestMiniQuestDto,
  type QuestProblemListItemDto,
  type QuestStreakDto,
} from '@services/api/quest';
import { skillShortName } from '@utils/string';
import type {
  CalendarDayState,
  Difficulty,
  PracticeOverview,
  Problem,
  ProblemStatus,
  Pick,
  Quest,
  SkillName,
  StreakCalendar,
} from '../models/practice.types';

const DIFFICULTY: Record<string, Difficulty> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

const STATUS: Record<string, ProblemStatus> = {
  solved: 'solved',
  attempted: 'tried',
  unsolved: 'new',
};

/** "dynamic-programming" → "Dynamic programming" */
export function humanizeTag(tag: string): string {
  const t = tag.replace(/[-_]+/g, ' ').trim();
  if (/^(bfs|dfs|sql|dp|oop)$/i.test(t)) return t.toUpperCase();
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

/**
 * The API has no skill per problem: SQL / Java / Python problems carry the
 * language as a tag; everything else is algorithmic practice (DSA).
 */
/** Fallback when a problem has no skill: guess from the tags. */
export function skillOf(tags: string[]): SkillName {
  const t = tags.map(x => x.toLowerCase());
  if (t.includes('sql')) return 'SQL';
  if (t.includes('java')) return 'Java';
  if (t.includes('python')) return 'Python';
  return 'DSA';
}

export function toProblem(dto: QuestProblemListItemDto): Problem {
  const topic = dto.tags
    .filter(t => !/^(sql|java|python)$/i.test(t))
    .map(humanizeTag)[0];
  return {
    id: String(dto.id),
    title: dto.title,
    difficulty: DIFFICULTY[dto.difficulty] ?? 'Medium',
    skill: dto.skill ? skillShortName(dto.skill.title) : skillOf(dto.tags),
    level: dto.level ? `L${dto.level}` : '',
    topic: topic ?? '',
    status: STATUS[dto.status] ?? 'new',
    minutes: dto.est_minutes ?? 0,
    tags: dto.tags,
    problemType: dto.problem_type,
  };
}

const isWeekly = (q: QuestMiniQuestDto) =>
  /week/i.test(q.title) || !/^\d{4}-\d{2}-\d{2}$/.test(q.occurrence_key);

/** "Ends tonight, 11:59 PM" · "Ends Fri, 11:59 PM" · "Opens tomorrow, 12:00 AM" · "Completed" */
export function questDue(q: QuestMiniQuestDto, now: number): string {
  if (q.state === 'completed') return 'Completed';
  const closes = toIst(q.closes_at);
  const opens = toIst(q.opens_at);
  const today = toIst(now);
  const day = (d: ReturnType<typeof toIst>, tonight: string) =>
    d.isSame(today, 'day')
      ? tonight
      : d.isSame(today.add(1, 'day'), 'day')
      ? 'tomorrow'
      : d.format('ddd');
  if (q.window === 'upcoming') {
    return `Opens ${day(opens, 'today')}, ${opens.format('h:mm A')}`;
  }
  if (q.window === 'closed') return 'Ended';
  return `Ends ${day(closes, 'tonight')}, ${closes.format('h:mm A')}`;
}

/**
 * Open and upcoming Mini Quests. `problemId` is the first unsolved problem of
 * an open one (from its detail); '' while it hasn't opened (not playable).
 */
export function toQuest(
  dto: QuestMiniQuestDto,
  now: number,
  detail?: QuestMiniQuestDto | null,
): Quest {
  const weekly = isWeekly(dto);
  const problems = detail?.problems ?? [];
  const next = problems.find(p => !p.solved) ?? problems[0];
  return {
    id: String(dto.id),
    title: dto.title,
    kind: weekly ? 'Weekly' : 'Daily',
    icon: weekly ? 'layers' : 'zap',
    tone: weekly ? 'secondary' : 'primary',
    due: questDue(dto, now),
    // what the published reward rules pay on completion (null → no chip)
    xp: dto.xp ?? 0,
    solved: dto.items_done,
    total: dto.items_total,
    required: dto.is_mandatory,
    problemId: dto.window === 'open' && next ? String(next.problem_id) : '',
  };
}

/** Streak days of the current month (India time), week starting Monday. */
export function toCalendar(
  streak: QuestStreakDto,
  questsCompleted: number,
): StreakCalendar {
  const today = toIst(`${streak.today}T12:00:00+05:30`);
  const first = today.startOf('month');
  const byDate = new Map(streak.calendar.map(d => [d.date, d.state]));
  const state = (date: string): CalendarDayState => {
    const s = byDate.get(date);
    if (date === streak.today)
      return streak.qualified_today ? 'qualified' : 'today';
    if (s === 'qualified') return 'qualified';
    if (s === 'frozen' || s === 'holiday') return 'holiday';
    return 'open';
  };
  return {
    monthLabel: today.format('MMMM YYYY'),
    leadingBlanks: (first.day() + 6) % 7,
    days: Array.from({ length: today.daysInMonth() }, (_, i) => ({
      day: i + 1,
      state: state(first.add(i, 'day').format('YYYY-MM-DD')),
    })),
    currentStreak: streak.current,
    bestStreak: streak.longest,
    questsCompleted,
  };
}

/** "18 Dec 2026, 11:59 pm" in India time (web `B`). */
const dateTime = (iso: string) => toIst(iso).format('D MMM YYYY, h:mm a');

/** Open quests that still count (web: not missed or expired). */
export const openQuests = (list: QuestMiniQuestDto[]) =>
  list.filter(
    q => q.window === 'open' && !['missed', 'expired'].includes(q.state),
  );

/**
 * "For you" with the web app's rules (Practice page): up to 2 assignments,
 * today's open quest (the first not completed), then the first unsolved
 * problem while there are fewer than 3 cards. Same data as the web:
 * GET /quest/home and GET /quest/problems (server order).
 */
export function toPicks(input: {
  assignments: QuestAssignmentDto[];
  miniQuests: QuestMiniQuestDto[];
  problems: QuestProblemListItemDto[];
}): Pick[] {
  const picks: Pick[] = [];
  for (const a of input.assignments.slice(0, 2)) {
    const next = a.problems.find(p => !p.solved_here) ?? a.problems[0];
    picks.push({
      key: `a${a.id}`,
      icon: 'calendar',
      kicker: 'Task from your mentor',
      title: a.title,
      meta: `${a.progress?.solved ?? 0} of ${a.progress?.total ?? 0} solved`,
      tags: [a.due_at ? `Due ${dateTime(a.due_at)}` : 'No due date'],
      cta: 'Open task',
      action: {
        kind: 'assignment',
        assignmentId: String(a.id),
        problemId: next ? String(next.problem_id) : null,
      },
    });
  }
  const open = openQuests(input.miniQuests);
  const q = open.find(x => x.state !== 'completed') ?? open[0];
  if (q) {
    picks.push({
      key: `q${q.id}`,
      icon: 'flame',
      kicker: q.is_mandatory
        ? 'Required for your class'
        : "Counts for today's quest",
      title: q.title,
      meta: `${q.items_done} of ${q.items_total} done`,
      tags: [`Closes ${dateTime(q.closes_at)}`, 'Keeps your streak'],
      cta: 'Open quest',
      action: { kind: 'quest' },
    });
  }
  const fresh = input.problems.find(p => p.status === 'unsolved');
  if (fresh && picks.length < 3) {
    picks.push({
      key: `p${fresh.id}`,
      icon: 'target',
      kicker: 'Something new to try',
      title: fresh.title,
      difficulty: DIFFICULTY[fresh.difficulty] ?? 'Medium',
      meta: fresh.tags.slice(0, 2).join(' · '),
      tags: [],
      cta: 'Solve problem',
      action: { kind: 'problem', problemId: String(fresh.id) },
    });
  }
  return picks;
}

export function toPracticeOverview(input: {
  problems: QuestProblemListItemDto[];
  miniQuests: QuestMiniQuestDto[];
  details: Record<number, QuestMiniQuestDto | null>;
  streak: QuestStreakDto;
  /** from GET /quest/home, like the web's Practice page */
  assignments: QuestAssignmentDto[];
  now: number;
}): PracticeOverview {
  const problems = input.problems.map(toProblem);
  const quests = input.miniQuests
    .filter(q => q.window === 'open' || q.window === 'upcoming')
    .sort(
      (a, b) =>
        (parseServerDate(a.opens_at) ?? 0) - (parseServerDate(b.opens_at) ?? 0),
    )
    .map(q => toQuest(q, input.now, input.details[q.id]));
  const completed = input.miniQuests.filter(
    q => q.state === 'completed',
  ).length;
  return {
    problems,
    picks: toPicks({
      assignments: input.assignments,
      miniQuests: input.miniQuests,
      problems: input.problems,
    }),
    openQuestCount: openQuests(input.miniQuests).length,
    quests,
    calendar: toCalendar(input.streak, completed),
    bookmarks: input.problems.filter(p => p.bookmarked).map(p => String(p.id)),
  };
}
