import { sample } from '@services/api/quest/__samples__';
import {
  humanizeTag,
  questDue,
  skillOf,
  toCalendar,
  toPracticeOverview,
  toProblem,
} from '../practice.mappers';

const now = Date.parse(sample('miniQuests').server_time!);

const overview = () =>
  toPracticeOverview({
    problems: sample('problems').items,
    miniQuests: sample('miniQuests').items,
    details: { 4: sample('miniQuest') },
    streak: sample('streak'),
    assignments: sample('assignments').items,
    now,
  });

describe('practice mappers (real samples)', () => {
  it('maps problems: status, difficulty, topic from tags, bookmarks', () => {
    const p = toProblem(sample('problems').items[1]);
    expect(p).toMatchObject({
      id: '4',
      title: 'Maximum Subarray Sum',
      difficulty: 'Medium',
      skill: 'DSA',
      topic: 'Arrays',
      status: 'tried',
      // server skill { title: "Data Structures and Algorithms" }, level 1, est_minutes 30
      level: 'L1',
      minutes: 30,
    });
    // skill from the server, not guessed from tags
    expect(toProblem(sample('problems').items[0]).skill).toBe('Python');
    expect(overview().bookmarks).toEqual(['5']);
  });

  it('keeps open and upcoming quests; only the open one is playable', () => {
    const q = overview().quests;
    expect(q.map(x => x.id)).toEqual(['4', '7']);
    expect(q[0]).toMatchObject({
      kind: 'Daily',
      solved: 0,
      total: 2,
      problemId: '3',
      due: 'Ends tonight, 11:59 PM',
      xp: 15,
    });
    // opens 18:30 UTC = midnight in India
    expect(q[1]).toMatchObject({
      problemId: '',
      due: 'Opens tomorrow, 12:00 AM',
    });
  });

  it('"For you" uses the web rules: assignment, open quest, a new problem', () => {
    const o = overview();
    expect(
      o.picks.map(x => ({
        kicker: x.kicker,
        title: x.title,
        difficulty: x.difficulty,
        meta: x.meta,
        tags: x.tags,
        cta: x.cta,
      })),
    ).toEqual([
      {
        kicker: 'Task from your mentor',
        title: 'Week 1 practice: Arrays and Strings',
        difficulty: undefined,
        meta: '1 of 3 solved',
        tags: ['Due 18 Dec 2026, 11:59 pm'],
        cta: 'Open task',
      },
      {
        kicker: "Counts for today's quest",
        title: 'Daily Warm-up',
        difficulty: undefined,
        meta: '0 of 2 done',
        tags: ['Closes 14 Dec 2026, 11:59 pm', 'Keeps your streak'],
        cta: 'Open quest',
      },
      {
        kicker: 'Something new to try',
        title: 'Number of Islands',
        difficulty: 'Medium',
        meta: 'graphs · bfs',
        tags: [],
        cta: 'Solve problem',
      },
    ]);
    // the task opens its next unsolved problem with the assignment context
    expect(o.picks[0].action).toEqual({
      kind: 'assignment',
      assignmentId: '1',
      problemId: '3',
    });
    // the badge counts open quests only (not the upcoming one)
    expect(o.openQuestCount).toBe(1);
  });

  it('builds the month calendar in India time', () => {
    const c = toCalendar(sample('streak'), 1);
    expect(c.monthLabel).toBe('December 2026');
    expect(c.leadingBlanks).toBe(1); // 1 Dec 2026 is a Tuesday
    expect(c.days).toHaveLength(31);
    expect(c.days[6].state).toBe('qualified'); // 7 Dec
    expect(c.days[13].state).toBe('today');
    expect(c.days[7].state).toBe('open');
    expect(c).toMatchObject({
      currentStreak: 4,
      bestStreak: 4,
      questsCompleted: 1,
    });
  });

  it('helpers', () => {
    expect(humanizeTag('dynamic-programming')).toBe('Dynamic programming');
    expect(humanizeTag('bfs')).toBe('BFS');
    expect(skillOf(['sql', 'joins'])).toBe('SQL');
    expect(skillOf(['arrays'])).toBe('DSA');
    const done = { ...sample('miniQuests').items[0], state: 'completed' };
    expect(questDue(done, now)).toBe('Completed');
  });
});
