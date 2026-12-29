import { sample } from '@services/api/quest/__samples__';
import { shortName, toDiagnostic, toSkill } from '../skills.mappers';

describe('skills mappers (real /quest/mastery sample)', () => {
  const [dsa, ps, python] = sample('mastery').skills;

  it('shortens long titles', () => {
    expect(shortName('Data Structures and Algorithms')).toBe('DSA');
    expect(shortName('Python')).toBe('Python');
  });

  it('maps levels, topics and the server steps', () => {
    const s = toSkill(dsa, 0);
    expect(s).toMatchObject({
      id: 'demo-dsa',
      name: 'DSA',
      level: 0,
      goal: 2,
      next: 'Solve 4 L1 practice problems',
      left: '2 steps left for L1',
      unlockOrder: 'mixed',
      progressPct: 33,
      // mastery focus.topics[].practice_problem_id: Arrays → problem 4
      practiceProblemId: '4',
    });
    expect(s.levelNames?.[0]).toBe('Beginner');
    expect(s.steps?.map(g => [g.status, g.detail])).toEqual([
      ['now', '3 of 4 solved'],
      ['done', 'Done'],
      ['now', 'To do'],
    ]);
    expect(s.topics[0]).toEqual({
      name: 'Arrays',
      solved: 1,
      required: 2,
      locked: false,
      practiceProblemId: '4',
    });
    // a topic with no unsolved problem falls back to the Practice tab
    expect(s.topics[1].practiceProblemId).toBe('');
  });

  it('fills "About this goal" like the web', () => {
    expect(toSkill(dsa, 0).goalInfo).toEqual({
      goal: 'L2 Practitioner',
      due: '24 Dec 2026',
      status: 'At risk',
    });
    expect(toSkill(dsa, 0).unlockOrder).toBe('mixed');
  });

  it('a reached goal says so', () => {
    expect(toSkill(ps, 1).left).toBe('Semester goal reached');
    expect(toSkill(python, 2).unlockOrder).toBe('inOrder');
  });

  describe('toDiagnostic (real /quest/diagnostic sample)', () => {
    const mastery = sample('mastery').skills;
    const base = sample('diagnostic');
    const d = base.diagnostic!;

    it('an open check the student can start', () => {
      expect(toDiagnostic(base, mastery)).toMatchObject({
        state: 'open',
        assessmentId: '4',
        questions: 9,
        durationMinutes: 20,
        maxAttempts: 1,
        skills: ['Python', 'SQL'],
        windowLabel: 'Open until 13 Feb 2027',
        suggestions: [],
      });
    });

    it('running, blocked, not open yet, none', () => {
      const st = (over: Partial<typeof d>) =>
        toDiagnostic({ ...base, diagnostic: { ...d, ...over } }, mastery).state;
      expect(
        st({
          attempt: {
            id: 9,
            state: 'in_progress',
            started_at: d.opens_at,
            submitted_at: null,
          },
        }),
      ).toBe('running');
      expect(st({ can_start: false, blocked_reason: 'no_attempts_left' })).toBe(
        'blocked',
      );
      expect(st({ window: 'upcoming' })).toBe('notOpen');
      expect(toDiagnostic({ ...base, diagnostic: null }).state).toBe('none');
    });

    it('after the real attempt: done, a suggestion per skill with level scores', () => {
      const r = toDiagnostic(sample('diagnosticDone'), mastery);
      expect(r.timeTaken).toBe('2:17');
      expect(r.canRetake).toBe(false);
      expect(r.state).toBe('done');
      expect(r.suggestions).toEqual([
        {
          skillId: 'demo-python',
          skill: 'Python',
          level: 1,
          levelLabel: 'Beginner',
          detail: 'L1 0/2 · L2 0/2 · L3 0/1',
          score: 0,
          maxScore: 5,
          toImprove: [1, 2, 3],
          goal: 3,
          confidenceNote: null,
        },
        {
          skillId: 'demo-sql',
          skill: 'SQL',
          level: 1,
          levelLabel: 'Beginner',
          detail: 'L1 0/2 · L2 0/1 · L3 0/1',
          score: 0,
          maxScore: 4,
          toImprove: [1, 2, 3],
          goal: 1,
          confidenceNote: null,
        },
      ]);
    });
  });
});
