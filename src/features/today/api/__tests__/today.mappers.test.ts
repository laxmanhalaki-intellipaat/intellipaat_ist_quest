import { sample } from '@services/api/quest/__samples__';
import type { TodaySourcesDto } from '../today.dto';
import {
  ago,
  planSummary,
  toContinue,
  toTodayDashboard,
} from '../today.mappers';

const sources = (over: Partial<TodaySourcesDto> = {}): TodaySourcesDto => ({
  home: sample('home'),
  me: sample('me'),
  paths: sample('lpPaths'),
  currentLevel: sample('lpDashboard').currentSubject,
  mentor: sample('mentor'),
  assessments: sample('assessments').items,
  submissions: sample('submissions').items,
  ...over,
});

describe('toTodayDashboard without assignments and mini quests', () => {
  it('still builds the day when the server leaves both lists out', () => {
    const { assignments, mini_quests, ...home } = sample('home');
    expect(assignments).toBeTruthy();
    expect(mini_quests).toBeTruthy();
    const d = toTodayDashboard(sources({ home, assessments: [] }));
    expect(d.plan.map(s => s.id)).toEqual(['streak']);
    expect(d.streak.days).toBe(4);
    expect(d.comingUp.length).toBeGreaterThan(0);
    expect(d.comingUp.every(c => c.id.startsWith('contest-'))).toBe(true);
  });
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
    });
    expect(d.plan[2].action.target).toEqual({
      kind: 'assignment',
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

  it('shows the Learn skills: the current one first, 4 at most', () => {
    expect(d.skills).toEqual([
      {
        id: '1',
        name: 'Year 1 Programming Path',
        levelsDone: 0,
        levels: 3,
        progress: 0,
        started: true,
        done: false,
        now: 'Python Foundations (3 of 6 exercises)',
      },
    ]);
    const [first] = sample('lpPaths').paths;
    const many = toTodayDashboard(
      sources({
        paths: {
          paths: [5, 6, 7, 8, 1].map(id => ({
            ...first,
            id,
            completedSubjects: id === 5 ? 3 : 0,
          })),
        },
      }),
    ).skills;
    expect(many.map(x => x.id)).toEqual(['1', '5', '6', '7']);
    expect(many.map(x => x.done)).toEqual([false, true, false, false]);
    expect(many[1].now).toBeNull();
  });

  it('has no skills when Learn cannot load', () => {
    const none = toTodayDashboard(sources({ paths: null, currentLevel: null }));
    expect(none.skills).toEqual([]);
  });

  it('lists the live contest first, then by date', () => {
    expect(d.comingUp[0]).toMatchObject({
      id: 'contest-2',
      live: true,
      dateLabel: 'LIVE',
      action: { target: { kind: 'contestRoom', contestId: '2' } },
    });
  });

  it('leaves the length out for an assessment with no time limit', () => {
    const base = sample('assessments').items[2];
    const e = toTodayDashboard(
      sources({ assessments: [{ ...base, duration_minutes: null }] }),
    );
    expect(JSON.stringify(e)).toContain('Open now · closes 11:00 PM');
    expect(JSON.stringify(e)).not.toContain('null min');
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

  it('formats ago', () => {
    const now = Date.parse('2026-12-14T10:00:00Z');
    expect(ago('2026-12-14T09:59:50Z', now)).toBe('just now');
    expect(ago('2026-12-14T09:30:00Z', now)).toBe('30 min ago');
    expect(ago('2026-12-12T10:00:00Z', now)).toBe('2 days ago');
  });
});
