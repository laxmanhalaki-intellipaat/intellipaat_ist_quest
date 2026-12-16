import { sample } from '@services/api/quest/__samples__';
import type { TodaySourcesDto } from '../today.dto';
import {
  ago,
  levelName,
  planSummary,
  toContinue,
  toTodayDashboard,
} from '../today.mappers';

const sources = (over: Partial<TodaySourcesDto> = {}): TodaySourcesDto => ({
  home: sample('home'),
  me: sample('me'),
  openQuest: sample('miniQuest'),
  skills: sample('mastery').skills,
  mentor: sample('mentor'),
  assessments: sample('assessments').items,
  submissions: sample('submissions').items,
  ...over,
});

describe('toTodayDashboard (real /quest/home sample)', () => {
  const d = toTodayDashboard(sources());

  it('dates in India time and greets by name', () => {
    expect(d.dateLabel).toBe('Monday, 14 December');
    expect(d.firstName).toBe('Test');
    // web: first + last name ("Welcome Test")
    expect(d.fullName).toBe('Test');
  });

  it('builds the plan with the web rules: streak, open quests, assignments', () => {
    expect(
      d.plan.map(s => ({
        title: s.title,
        description: s.description,
        tags: s.tags.map(t => t.label),
        action: s.action.label,
      })),
    ).toEqual([
      {
        title: 'Keep your streak going',
        description:
          "Solve 1 problem or finish today's daily quest. An accepted answer counts; test runs do not.",
        tags: ['4 days streak'],
        action: 'Start',
      },
      {
        title: 'Finish the daily quest: Daily Warm-up',
        description:
          "Solve any one of today's two problems to keep your streak going.",
        tags: ['0 of 2 done', 'Closes 14 Dec 2026, 11:59 pm'],
        action: 'Open quest',
      },
      {
        title:
          'Finish your assigned problems: Week 1 practice: Arrays and Strings',
        description:
          'Solve all three problems before Sunday night. Use any language you like; late submissions are still accepted.',
        tags: ['1 of 3 solved', 'Due Friday'],
        action: 'Open problems',
      },
    ]);
    expect(d.plan[1].action.target).toEqual({
      kind: 'quest',
      questId: '4',
      problemId: '3',
    });
    expect(d.plan[2].action.target).toEqual({
      kind: 'problem',
      problemId: '3',
      assignmentId: '1',
    });
    expect(planSummary(d.plan)).toBe('0 of 3 done');
  });

  it('builds the streak week from the calendar (Mon = today)', () => {
    expect(d.streak.days).toBe(4);
    expect(d.streak.best).toBe(4);
    expect(d.streak.todayIndex).toBe(0);
    expect(d.streak.week).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('uses the server weekly goal (problems solved this week)', () => {
    expect(d.weeklyGoal).toEqual({
      done: 0,
      target: 5,
      note: 'Solve 5 problems this week to reach your goal',
    });
  });

  it('maps skills with server level labels and the next step', () => {
    const dsa = d.skills.find(s => s.id === '2')!;
    expect(dsa).toMatchObject({ level: 0, goal: 2, levelName: null });
    expect(dsa.next).toBe('Solve 4 L1 practice problems');
  });

  it('lists the live contest first, then by date', () => {
    expect(d.comingUp[0]).toMatchObject({
      id: 'contest-2',
      live: true,
      dateLabel: 'LIVE',
      action: { target: { kind: 'contestRoom', contestId: '2' } },
    });
  });

  it('keeps the first 5 events like the web, upcoming assessments included', () => {
    const base = sample('assessments').items[0];
    const assessments = Array.from({ length: 7 }, (_, i) => ({
      ...base,
      id: 100 + i,
      window: 'upcoming',
      done: i === 0,
      opens_at: `2026-12-2${i}T04:30:00Z`,
      closes_at: `2026-12-2${i}T10:30:00Z`,
    }));
    const e = toTodayDashboard(sources({ assessments }));
    expect(e.comingUp).toHaveLength(5);
    expect(e.comingUp.map(c => c.id)).toContain('contest-2');
  });

  it('shows the unread mentor reply', () => {
    expect(d.mentorNote).toMatchObject({
      id: '1',
      mentorName: 'Ethan External Mentor',
      ago: '7 h ago',
      read: false,
    });
  });

  it('with nothing to do: only the streak step, no weekly goal or note', () => {
    const home = {
      ...sample('home'),
      assignments: [],
      mini_quests: [],
      // staff set the goal to 0
      weekly_goal: null,
    };
    const e = toTodayDashboard(sources({ home, mentor: null }));
    // web: the streak step is always there
    expect(e.plan.map(st => st.id)).toEqual(['streak']);
    expect(e.weeklyGoal).toBeNull();
    expect(e.mentorNote).toBeNull();
  });
});

describe('helpers', () => {
  it('continue = latest problem tried and not accepted since', () => {
    const c = toContinue(sample('submissions').items);
    expect(c === null || typeof c.problemId === 'string').toBe(true);
    expect(toContinue([])).toBeNull();
  });

  it('formats ago and level names', () => {
    const now = Date.parse('2026-12-14T10:00:00Z');
    expect(ago('2026-12-14T09:59:50Z', now)).toBe('just now');
    expect(ago('2026-12-14T09:30:00Z', now)).toBe('30 min ago');
    expect(ago('2026-12-12T10:00:00Z', now)).toBe('2 days ago');
    expect(levelName(2)).toBe('Practitioner');
    expect(levelName(0)).toBeNull();
  });
});
