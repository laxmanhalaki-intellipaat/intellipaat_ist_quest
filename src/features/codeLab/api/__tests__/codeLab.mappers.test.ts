import type { QuestRunDto } from '@services/api/quest';
import { sample } from '@services/api/quest/__samples__';
import { verdictLabel } from '@utils/verdict';
import {
  formatWhen,
  isFailure,
  toProblem,
  toRunResult,
  toSubmitResult,
} from '../codeLab.mappers';

const problem = toProblem(sample('problem'), sample('submissions').items);

describe('toProblem', () => {
  it('maps the statement, samples, languages and context', () => {
    expect(problem).toMatchObject({
      id: '1',
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Arrays', 'Hashing'],
      timeLimit: '2 s',
      memoryLimit: '256 MB',
      kind: 'stdin',
      solved: true,
      context: { type: 'assignment', id: 1 },
      contextTitle: 'Week 1 practice: Arrays and Strings',
      assignmentDue: 'Fri 18 Dec, 11:59 PM IST',
      hintsEnabled: true,
      allowCustomInput: true,
    });
    expect(problem.examples[0]).toEqual({
      input: '4 9\n2 7 11 15',
      expected: '1 2',
      note: 'a[1] + a[2] = 2 + 7 = 9.',
    });
    expect(problem.languages).toEqual(['c', 'cpp', 'java', 'python']);
    expect(problem.languageLabels.python).toBe('Python 3');
    expect(problem.starters.python).toMatch(/def main/);
    expect(problem.limits?.bounds).toMatch(/2 ≤ n/);
    expect(problem.submissions[0]).toMatchObject({
      id: '18',
      accepted: true,
      language: 'python',
    });
  });

  it('turns hints off in contests', () => {
    const dto = sample('problem');
    dto.context.type = 'contest';
    expect(toProblem(dto).hintsEnabled).toBe(false);
  });
});

describe('formatWhen', () => {
  it('shows India time relative to today', () => {
    const now = Date.parse('2026-12-14T10:00:00Z');
    expect(formatWhen('2026-12-14T04:30:00Z', now)).toBe('Today, 10:00 AM');
    expect(formatWhen('2026-12-13T14:00:00Z', now)).toBe('Yesterday, 7:30 PM');
    expect(formatWhen('2026-12-10T14:00:00Z', now)).toBe('10 Dec, 7:30 PM');
  });
});

const run = (over: Partial<QuestRunDto>): QuestRunDto => ({
  id: 1,
  status: 'done',
  verdict: 'accepted',
  input_kind: 'samples',
  compile_output: null,
  cases: [],
  created_at: '',
  finished_at: '',
  ...over,
});

describe('toRunResult', () => {
  it('reads cases with either field name', () => {
    const r = toRunResult(
      run({
        verdict: 'wrong_answer',
        cases: [
          {
            input: '4 9\n2 7 11 15',
            expected: '1 2',
            output: '1 2',
            verdict: 'accepted',
          },
          { expected_output: '2 3', actual_output: '0', passed: false },
        ],
      }),
      problem,
      false,
    );
    expect(r).toMatchObject({ kind: 'examples', passed: 1, total: 2 });
    if (!isFailure(r) && r.kind === 'examples') {
      expect(r.cases[1]).toEqual({
        input: '3 6\n3 2 4',
        expected: '2 3',
        output: '0',
        passed: false,
      });
    }
  });

  it('falls back to the examples when no cases are sent', () => {
    expect(toRunResult(run({}), problem, false)).toMatchObject({
      passed: 2,
      total: 2,
    });
  });

  it('sends compile errors, judge errors and a stuck queue to the Error tab', () => {
    expect(
      toRunResult(
        run({ verdict: 'compile_error', compile_output: 'SyntaxError' }),
        problem,
        false,
      ),
    ).toEqual({ error: 'SyntaxError' });
    expect(
      isFailure(toRunResult(run({ status: 'error' }), problem, false)),
    ).toBe(true);
    expect(
      toRunResult(run({ status: 'queued' }), problem, false),
    ).toMatchObject({ error: expect.stringMatching(/judge is busy/) });
  });

  it('shows the output of a custom run', () => {
    expect(
      toRunResult(run({ cases: [{ stdout: '42' }] }), problem, true),
    ).toEqual({ kind: 'custom', output: '42' });
  });
});

describe('toSubmitResult', () => {
  it('maps an accepted submission', () => {
    expect(toSubmitResult(sample('submission'))).toMatchObject({
      accepted: true,
      passed: 4,
      total: 4,
      stoppedAt: 4,
      runtime: '35 ms',
      memory: '8.8 MB',
      late: false,
    });
  });

  it('stops at the first failed test', () => {
    const dto = {
      ...sample('submission'),
      verdict: 'wrong_answer',
      tests_passed: 2,
    };
    expect(toSubmitResult(dto)).toMatchObject({
      accepted: false,
      verdictLabel: 'Wrong answer',
      stoppedAt: 3,
    });
  });

  it('sends compile errors and unfinished submissions to the Error tab', () => {
    expect(
      toSubmitResult({
        ...sample('submission'),
        verdict: 'compile_error',
        compile_output: 'error: expected ;',
      }),
    ).toEqual({ error: 'error: expected ;' });
    expect(
      isFailure(toSubmitResult({ ...sample('submission'), status: 'queued' })),
    ).toBe(true);
    expect(verdictLabel('time_limit')).toBe('Time limit exceeded');
  });
});
