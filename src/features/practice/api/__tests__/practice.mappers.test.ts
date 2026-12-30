import { sample } from '@services/api/quest/__samples__';
import {
  humanizeTag,
  questDue,
  skillOf,
  toCalendar,
  toPracticeOverview,
  toAssignmentDetail,
  toAssignmentItems,
  toSubmissionDetail,
  toSubmissionItem,
  toProblem,
  toQuestDetail,
} from '../practice.mappers';

const now = Date.parse(sample('miniQuests').server_time!);

const overview = () =>
  toPracticeOverview({
    problems: sample('problems').items,
    miniQuests: sample('miniQuests').items,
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

  it('keeps open and upcoming quests; only the open one is open', () => {
    const q = overview().quests;
    expect(q.map(x => x.id)).toEqual(['4', '7']);
    expect(q[0]).toMatchObject({
      kind: 'Daily',
      solved: 0,
      total: 2,
      open: true,
      due: 'Ends tonight, 11:59 PM',
      xp: 15,
    });
    // opens 18:30 UTC = midnight in India
    expect(q[1]).toMatchObject({
      open: false,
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
    // the task opens its overview
    expect(o.picks[0].action).toEqual({
      kind: 'assignment',
      assignmentId: '1',
    });
    // the badge counts open quests only (not the upcoming one)
    expect(o.openQuestCount).toBe(1);
  });

  it('builds the quest overview from GET /quest/mini-quests/{id}', () => {
    expect(toQuestDetail(sample('miniQuest'))).toEqual({
      id: '4',
      title: 'Daily Warm-up',
      // opens 18:30 UTC = midnight in India, closes 18:29 UTC = 11:59 pm
      subtitle: '14 Dec 2026, 12:00 am – 14 Dec 2026, 11:59 pm',
      description:
        "Solve any one of today's two problems to keep your streak going.",
      solved: 0,
      total: 2,
      status: 'not_started',
      statusLabel: 'Not started',
      open: true,
      note: null,
      problems: [
        {
          id: '3',
          title: 'Reverse the Words',
          difficulty: 'Easy',
          solved: false,
          optional: false,
        },
        {
          id: '2',
          title: 'Balanced Brackets',
          difficulty: 'Easy',
          solved: false,
          optional: false,
        },
      ],
    });
  });

  it('quest status: in progress, completed, missed; closed quests are not playable', () => {
    const base = sample('miniQuest');
    expect(toQuestDetail({ ...base, items_done: 1 })).toMatchObject({
      status: 'in_progress',
      statusLabel: 'In progress',
    });
    expect(
      toQuestDetail({ ...base, state: 'completed', items_done: 1 }),
    ).toMatchObject({ status: 'completed', statusLabel: 'Completed' });
    expect(
      toQuestDetail({ ...base, state: 'expired', window: 'closed' }),
    ).toMatchObject({
      status: 'missed',
      statusLabel: 'Missed',
      open: false,
      note: 'This quest has ended.',
    });
    expect(toQuestDetail({ ...base, window: 'upcoming' })).toMatchObject({
      open: false,
      note: 'This quest opens on 14 Dec 2026, 12:00 am.',
    });
  });

  it('builds the assignment overview from GET /quest/assignments/{id}', () => {
    // a day before it is due (due 18:29 UTC = 11:59 pm in India)
    const before = Date.parse('2026-12-17T10:00:00+00:00');
    const a = toAssignmentDetail(sample('assignment'), before);
    expect(a).toMatchObject({
      id: '1',
      title: 'Week 1 practice: Arrays and Strings',
      subtitle: 'Due 18 Dec 2026, 11:59 pm',
      solved: 1,
      total: 3,
      status: 'in_progress',
      statusLabel: 'In progress',
      open: true,
      note: null,
    });
    expect(a.description).toMatch(/^Solve all three problems/);
    expect(a.problems.map(p => [p.id, p.difficulty, p.solved])).toEqual([
      ['1', 'Easy', true],
      ['3', 'Easy', false],
      ['4', 'Medium', false],
    ]);
  });

  it('assignment: extension, past due, not started yet, optional problems', () => {
    const base = sample('assignment');
    const after = Date.parse('2026-12-19T10:00:00+00:00');
    expect(toAssignmentDetail(base, after)).toMatchObject({
      open: true,
      note: 'The due date has passed. Late answers are still accepted.',
    });
    expect(
      toAssignmentDetail(
        {
          ...base,
          progress: {
            ...base.progress,
            extended_due_at: '2026-12-20T18:29:00+00:00',
          },
        },
        after,
      ),
    ).toMatchObject({
      subtitle: 'Due 20 Dec 2026, 11:59 pm (extended)',
      note: null,
    });
    const early = Date.parse('2026-12-10T10:00:00+00:00');
    expect(toAssignmentDetail(base, early)).toMatchObject({
      open: false,
      note: 'This task opens on 11 Dec 2026, 12:00 pm.',
    });
    const optional = toAssignmentDetail(
      {
        ...base,
        problems: base.problems.map(p => ({ ...p, required: false })),
      },
      early,
    );
    expect(optional.problems.every(p => p.optional)).toBe(true);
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

describe('toAssignmentItems', () => {
  const base = sample('assignment');
  const before = Date.parse('2026-12-14T00:00:00Z');
  const after = Date.parse('2026-12-20T00:00:00Z');
  const status = (over: object, progress: object, at: number) =>
    toAssignmentItems(
      [{ ...base, ...over, progress: { ...base.progress, ...progress } }],
      at,
    )[0].status;

  it("uses the web's status rules", () => {
    expect(status({}, { status: 'not_started' }, before)).toBe('New');
    expect(status({}, {}, before)).toBe('In progress');
    expect(status({}, {}, after)).toBe('Late');
    expect(status({ late_policy: 'block' }, {}, after)).toBe('Closed');
    expect(status({ status: 'closed' }, {}, before)).toBe('Closed');
    expect(status({ status: 'closed' }, { done: true }, after)).toBe(
      'Completed',
    );
    // an extension moves the due date
    expect(status({}, { extended_due_at: '2026-12-25T00:00:00Z' }, after)).toBe(
      'In progress',
    );
  });

  it('puts finished ones last', () => {
    const done = { ...base, id: 9, progress: { ...base.progress, done: true } };
    expect(toAssignmentItems([done, base], before).map(a => a.id)).toEqual([
      '1',
      '9',
    ]);
  });

  it('one finished late is completed on its own page too', () => {
    const late = {
      ...base,
      progress: { ...base.progress, status: 'late', solved: 3 },
    };
    expect(toAssignmentDetail(late, after)).toMatchObject({
      status: 'completed',
      note: null,
    });
  });
});

describe('submissions', () => {
  const s = sample('submission');
  it('shows one not judged yet', () => {
    expect(
      toSubmissionItem({ ...s, verdict: null, status: 'queued' }).verdict,
    ).toBe('In queue');
    expect(
      toSubmissionItem({ ...s, verdict: 'pending', status: 'judging' }).verdict,
    ).toBe('Judging…');
  });
  it('opens the problem where it was submitted', () => {
    const problem = (context_type: typeof s.context_type, id: number | null) =>
      toSubmissionDetail({ ...s, context_type, context_id: id }).problem;
    expect(problem('assignment', 3)).toEqual({
      problemId: '1',
      assignmentId: '3',
    });
    expect(problem('mini_quest', 4)).toEqual({
      problemId: '1',
      mode: 'quest',
      questId: '4',
    });
    expect(problem('contest', 5)).toEqual({
      problemId: '1',
      mode: 'contest',
      contestId: '5',
    });
    expect(problem('practice', null)).toEqual({ problemId: '1' });
  });
  it('fills the facts, with a dash for what is missing', () => {
    const value = (d: typeof s, label: string) =>
      toSubmissionDetail(d).facts.find(f => f.label === label)?.value;
    expect(value(s, 'Tests')).toBe('4/4');
    expect(value(s, 'Time / memory')).toBe('35 ms · 8.8 MB');
    const none = { ...s, tests_total: null, time_ms: null, memory_kb: null };
    expect(value(none, 'Tests')).toBe('—');
    expect(value(none, 'Time / memory')).toBe('— · —');
    expect(value({ ...s, is_late: true }, 'Where')).toBe(
      'assignment · attempt 1 · late',
    );
  });
});
