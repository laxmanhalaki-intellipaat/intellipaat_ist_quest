import {
  answerChosen,
  appSwitched,
  assessmentsReducer,
  attemptLeft,
  attemptLoaded,
  attemptSubmitted,
  flagToggled,
  questionShown,
  welcomeDismissed,
} from '../assessments.slice';

const loaded = (
  over: Partial<{
    attemptId: number;
    endsAt: number;
    answers: Record<number, number>;
    submitted: boolean;
    now: number;
  }> = {},
) =>
  attemptLoaded({
    id: 'a2',
    attemptId: 7,
    endsAt: 1_000 + 30 * 60_000,
    answers: {},
    submitted: false,
    now: 1_000,
    ...over,
  });

const start = () => assessmentsReducer(undefined, loaded());

describe('assessments slice', () => {
  it('keeps the server attempt and its end time', () => {
    const s = start();
    expect(s.attempts.a2).toMatchObject({
      attemptId: 7,
      startedAt: 1_000,
      endsAt: 1_000 + 30 * 60_000,
      index: 0,
    });
  });

  it('a reload of the same attempt keeps screen state; local answers win', () => {
    let s = start();
    s = assessmentsReducer(s, questionShown({ id: 'a2', index: 3 }));
    s = assessmentsReducer(s, answerChosen({ id: 'a2', index: 0, option: 2 }));
    s = assessmentsReducer(
      s,
      loaded({ endsAt: 50_000, answers: { 0: 1, 4: 3 }, now: 9_000 }),
    );
    expect(s.attempts.a2).toMatchObject({
      startedAt: 1_000,
      endsAt: 50_000,
      index: 3,
      answers: { 0: 2, 4: 3 },
      submittedAt: null,
    });
    s = assessmentsReducer(s, loaded({ submitted: true, now: 9_500 }));
    expect(s.attempts.a2.submittedAt).toBe(9_500);
  });

  it('a new attempt id starts fresh', () => {
    let s = start();
    s = assessmentsReducer(s, flagToggled({ id: 'a2', index: 1 }));
    s = assessmentsReducer(s, loaded({ attemptId: 8, now: 2_000 }));
    expect(s.attempts.a2).toMatchObject({
      attemptId: 8,
      startedAt: 2_000,
      flags: {},
    });
  });

  it('autosaves answers, position and flags', () => {
    let s = start();
    s = assessmentsReducer(s, answerChosen({ id: 'a2', index: 0, option: 2 }));
    s = assessmentsReducer(s, questionShown({ id: 'a2', index: 5 }));
    s = assessmentsReducer(s, flagToggled({ id: 'a2', index: 5 }));
    expect(s.attempts.a2).toMatchObject({
      answers: { 0: 2 },
      index: 5,
      flags: { 5: true },
    });
    s = assessmentsReducer(s, flagToggled({ id: 'a2', index: 5 }));
    expect(s.attempts.a2.flags[5]).toBe(false);
  });

  it('notes leaving and app switches, and clears the welcome on OK', () => {
    let s = start();
    s = assessmentsReducer(s, appSwitched({ id: 'a2' }));
    s = assessmentsReducer(s, appSwitched({ id: 'a2' }));
    expect(s.attempts.a2).toMatchObject({ appSwitches: 2, away: true });
    s = assessmentsReducer(s, welcomeDismissed({ id: 'a2' }));
    expect(s.attempts.a2.away).toBe(false);
    s = assessmentsReducer(s, attemptLeft({ id: 'a2' }));
    expect(s.attempts.a2.away).toBe(true);
  });

  it('freezes the attempt once submitted', () => {
    let s = start();
    s = assessmentsReducer(
      s,
      attemptSubmitted({ id: 'a2', now: 5_000, timedOut: true }),
    );
    s = assessmentsReducer(s, answerChosen({ id: 'a2', index: 1, option: 1 }));
    expect(s.attempts.a2).toMatchObject({
      submittedAt: 5_000,
      timedOut: true,
      answers: {},
    });
  });
});
