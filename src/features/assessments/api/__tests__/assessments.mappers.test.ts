import { sample } from '@services/api/quest/__samples__';
import {
  isTodo,
  splitQuestion,
  toAssessment,
  toAttempt,
  toCompleted,
  toResult,
  toServerAnswers,
} from '../assessments.mappers';

describe('assessments mappers (real /quest/assessments sample)', () => {
  const [closed, diagnostic, open, upcoming] = sample('assessments').items;

  it('splits to do and completed', () => {
    expect([closed, diagnostic, open, upcoming].map(isTodo)).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it('maps an open paper with the window in India time', () => {
    expect(toAssessment(open)).toMatchObject({
      id: '1',
      kind: 'Weekly checkpoint',
      status: 'open',
      window: 'Open until Wed 16 Dec, 11:00 PM IST',
      meta: ['20 min', '1 section · 8 questions', '1 attempt'],
    });
    expect(toAssessment(upcoming).meta[0]).toBe('90 min');
  });

  it('a released pass is qualified with its score', () => {
    expect(toCompleted(closed)).toMatchObject({
      result: 'Qualified · 70%',
      tone: 'success',
      resultId: '3',
    });
    expect(toResult(closed)).toMatchObject({
      score: 70,
      qualified: true,
      passMark: 40,
      topics: [{ name: 'General', score: 70 }],
      facultyNote: '',
    });
  });

  it('an unreleased or missed paper has no result', () => {
    const pending = {
      ...closed,
      result: { ...closed.result!, released: false },
    };
    expect(toCompleted(pending).result).toBe('Result not released yet');
    expect(toResult(pending)).toBeNull();
    expect(
      toCompleted({ ...upcoming, window: 'closed', done: false }).result,
    ).toBe('Missed');
  });
});

describe('attempt mappers (real GET /quest/assessments/attempts/1 sample)', () => {
  it('splits the code under a question from the question line', () => {
    expect(splitQuestion('What does this print?\n\nx = 1\nprint(x)')).toEqual({
      text: 'What does this print?',
      code: 'x = 1\nprint(x)',
    });
    expect(splitQuestion('Which statement leaves a loop?')).toEqual({
      text: 'Which statement leaves a loop?',
      code: null,
    });
  });

  it('maps the paper, the saved answers and the end time on the phone clock', () => {
    const dto = sample('attempt');
    // phone clock 1 minute ahead of the server
    const serverNow = Date.parse(dto.server_time);
    const s = toAttempt(dto, '3', serverNow + 60_000);
    expect(s.attemptId).toBe(1);
    expect(s.submitted).toBe(true);
    expect(s.endsAt).toBe(Date.parse(dto.ends_at) + 60_000);
    expect(s.paper.sections).toEqual([
      { letter: 'A', name: 'Loops and conditions', from: 0, to: 10 },
    ]);
    expect(s.paper.questions[0]).toMatchObject({
      id: '1',
      text: 'How many times does the body of this loop run?',
      code: 'for i in range(5):\n    ...',
      options: ['4', '5', '6', 'Forever'],
      optionKeys: ['a', 'b', 'c', 'd'],
      answerable: true,
    });
    // saved "b" for question 1 → option 1
    expect(s.answers[0]).toBe(1);
    expect(s.paper.rules[0]).toMatch(/^20 minutes, 10 questions/);
  });

  it('turns answers back into option keys by question id', () => {
    const { paper } = toAttempt(sample('attempt'), '3');
    expect(toServerAnswers(paper, { 0: 1, 2: 2 })).toEqual({
      '1': 'b',
      '3': 'c',
    });
  });

  it('does not answer question types the app cannot show', () => {
    const dto = sample('attempt');
    dto.sections[0].questions[0].type = 'descriptive';
    const { paper } = toAttempt(dto, '3');
    expect(paper.questions[0].answerable).toBe(false);
    expect(toServerAnswers(paper, { 0: 1 })).toEqual({});
  });

  it('a taken diagnostic has no pass or fail (the server still says "pass")', () => {
    const diag = sample('assessments').items.find(
      a => a.purpose === 'diagnostic',
    )!;
    // the real result after the test student's attempt (15 Dec)
    const taken = {
      ...diag,
      done: true,
      attempts_used: 1,
      result: {
        attempt_id: 2,
        state: 'evaluated',
        submitted_at: '2026-12-15T13:01:56+00:00',
        released: true,
        result_state: 'pass',
        score: 0,
        max_score: 9,
        pass_mark: null,
        faculty_note: null,
      },
    };
    expect(toCompleted(taken)).toMatchObject({
      result: 'Suggested levels ready',
      note: '0 of 9 marks',
      tone: 'neutral',
      resultId: null,
      diagnostic: true,
    });
  });
});
