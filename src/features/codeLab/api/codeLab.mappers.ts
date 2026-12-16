import {
  toIst,
  type QuestProblemDto,
  type QuestRunCaseDto,
  type QuestRunDto,
  type QuestSubmissionDto,
} from '@services/api/quest';
import type {
  LabContext,
  LabHint,
  LabProblem,
  Language,
  RunResult,
  SubmitResult,
  Submission,
  TestCaseResult,
} from '../models/codeLab.types';

const LANGUAGES: Language[] = [
  'python',
  'cpp',
  'java',
  'javascript',
  'c',
  'sql',
];

/** Server runtime code → Language, or null for one the app doesn't know. */
export function toLanguage(code: string): Language | null {
  return (LANGUAGES as string[]).includes(code) ? (code as Language) : null;
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "dynamic-programming" → "Dynamic programming" */
export const tagLabel = (tag: string) => cap(tag.replace(/[-_]+/g, ' '));

/** Deadline in India time: "Fri 18 Dec, 11:59 PM IST" */
export function formatDue(iso: string): string {
  return `${toIst(iso).format('ddd D MMM, h:mm A')} IST`;
}

/** "Today, 9:12 AM" · "Yesterday, 7:30 PM" · "13 Dec, 7:30 PM" (India time) */
export function formatWhen(iso: string, now: number = Date.now()): string {
  const d = toIst(iso);
  const today = toIst(now).startOf('day');
  const days = today.diff(d.startOf('day'), 'day');
  const time = d.format('h:mm A');
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${d.format('D MMM')}, ${time}`;
}

function toHint(h: QuestProblemDto['hints'][number]): LabHint {
  const editorial = h.kind === 'editorial';
  return {
    key: editorial
      ? `editorial${h.ordinal > 1 ? h.ordinal : ''}`
      : `hint${h.ordinal}`,
    title: editorial ? 'Editorial' : `Hint ${h.ordinal}`,
    text: h.released ? h.body : null,
    released: h.released,
    releaseRule: h.release_rule,
    releaseAfterAttempts: h.release_after_attempts,
  };
}

export function toProblem(
  dto: QuestProblemDto,
  submissions: QuestSubmissionDto[] = [],
): LabProblem {
  const languages: Language[] = [];
  const languageLabels: Partial<Record<Language, string>> = {};
  const starters: Partial<Record<Language, string>> = {};
  dto.runtimes.forEach(r => {
    const l = toLanguage(r.code);
    if (!l) return;
    languages.push(l);
    languageLabels[l] = r.label;
    starters[l] = r.starter_code;
  });
  const sql = dto.problem_type === 'sql' || languages[0] === 'sql';
  const ctx = dto.context;
  const hints = [...dto.hints]
    // hints first, then the editorial
    .sort(
      (a, b) =>
        Number(a.kind === 'editorial') - Number(b.kind === 'editorial') ||
        a.ordinal - b.ordinal,
    )
    .map(toHint);
  const format = dto.input_format?.trim() ?? '';
  const output = dto.output_format?.trim() ?? '';
  const bounds = dto.constraints?.trim() ?? '';
  return {
    id: String(dto.id),
    slug: dto.slug,
    title: dto.title,
    difficulty: cap(dto.difficulty) as LabProblem['difficulty'],
    tags: dto.tags.map(tagLabel),
    timeLimit: `${+(dto.time_limit_ms / 1000).toFixed(1)} s`,
    memoryLimit: `${Math.round(dto.memory_limit_kb / 1024)} MB`,
    solved: dto.status.solved,
    attempted: dto.status.attempted,
    kind: sql ? 'sql' : 'stdin',
    statement: dto.statement,
    examples: [...dto.samples]
      .sort((a, b) => a.ordinal - b.ordinal)
      .map(s => ({
        input: s.input,
        expected: s.output,
        note: s.explanation ?? undefined,
      })),
    limits: format || output || bounds ? { format, output, bounds } : undefined,
    hints,
    hintsEnabled: ctx.hints_enabled && ctx.type !== 'contest',
    allowCustomInput: ctx.allow_custom_input,
    languages,
    languageLabels,
    starters,
    context: { type: ctx.type, id: ctx.id } as LabContext,
    contextTitle: ctx.type === 'practice' ? null : ctx.title,
    assignmentDue: ctx.deadline ? formatDue(ctx.deadline) : undefined,
    bookmarked: dto.bookmarked,
    submissions: submissions.map(toSubmission),
  };
}

export function toSubmission(dto: QuestSubmissionDto): Submission {
  return {
    id: String(dto.id),
    accepted: dto.verdict === 'accepted',
    language: toLanguage(dto.runtime) ?? 'python',
    when: formatWhen(dto.submitted_at),
  };
}

const VERDICTS: Record<string, string> = {
  accepted: 'Accepted',
  wrong_answer: 'Wrong answer',
  time_limit: 'Time limit exceeded',
  memory_limit: 'Memory limit exceeded',
  runtime_error: 'Runtime error',
  compile_error: 'Compilation error',
  output_limit: 'Output limit exceeded',
  partial: 'Partially correct',
};

/** "wrong_answer" → "Wrong answer" */
export function verdictLabel(verdict: string | null | undefined): string {
  if (!verdict) return 'Not judged';
  return VERDICTS[verdict] ?? cap(verdict.replace(/_/g, ' '));
}

/** A run or a submit that ends on the Error tab instead of Output. */
export type JudgeFailure = { error: string };

const firstText = (...values: (string | null | undefined)[]) =>
  values.find(v => typeof v === 'string') ?? null;

/** The run's cases are read defensively: no finished run was ever captured. */
function caseOf(
  c: QuestRunCaseDto,
  i: number,
  problem: LabProblem,
): TestCaseResult {
  const sampleCase = problem.examples[i];
  const expected =
    firstText(c.expected, c.expected_output) ?? sampleCase?.expected ?? '';
  const output = firstText(c.output, c.actual_output, c.stdout) ?? '';
  const passed =
    typeof c.passed === 'boolean'
      ? c.passed
      : c.verdict
      ? c.verdict === 'accepted' || c.verdict === 'passed' || c.verdict === 'ok'
      : output.trim() === expected.trim();
  return {
    input: firstText(c.input) ?? sampleCase?.input ?? '',
    expected,
    output,
    passed,
  };
}

/** GET /quest/runs/{id} (finished) → what the Output tab shows, or an error. */
export function toRunResult(
  dto: QuestRunDto,
  problem: LabProblem,
  custom: boolean,
): RunResult | JudgeFailure {
  if (dto.status !== 'done' && dto.status !== 'error') {
    return {
      error:
        'The judge is busy right now and your run is still waiting. Try again in a minute.',
    };
  }
  const cases = dto.cases ?? [];
  const stderr = cases.map(c => c.stderr).find(s => !!s?.trim());
  if (
    dto.verdict === 'compile_error' ||
    (dto.compile_output && !cases.length)
  ) {
    return { error: dto.compile_output?.trim() || 'Compilation failed.' };
  }
  if (dto.status === 'error') {
    return {
      error:
        dto.compile_output?.trim() ||
        stderr ||
        "The run couldn't finish on the judge. Try again.",
    };
  }
  if (dto.verdict === 'runtime_error' && stderr) return { error: stderr };
  if (custom) {
    const c = cases[0] ?? {};
    return {
      kind: 'custom',
      output: firstText(c.output, c.actual_output, c.stdout) ?? '',
    };
  }
  const mapped = cases.length
    ? cases.map((c, i) => caseOf(c, i, problem))
    : problem.examples.map(e => ({
        input: e.input,
        expected: e.expected,
        output: '',
        passed: dto.verdict === 'accepted',
      }));
  return {
    kind: 'examples',
    passed: mapped.filter(c => c.passed).length,
    total: mapped.length,
    cases: mapped,
  };
}

/** A judged submission → the Submit result, or the Error tab for compile errors. */
export function toSubmitResult(
  dto: QuestSubmissionDto,
): SubmitResult | JudgeFailure {
  if (dto.status === 'error' || dto.status === 'cancelled') {
    return {
      error:
        dto.status === 'cancelled'
          ? 'This submission was cancelled. Submit again.'
          : "The judge couldn't check this submission. Submit again.",
    };
  }
  if (dto.status !== 'judged') {
    return {
      error:
        'The judge is busy. Your submission is saved and will be checked; see My submissions in a few minutes.',
    };
  }
  if (dto.verdict === 'compile_error') {
    return { error: dto.compile_output?.trim() || 'Compilation failed.' };
  }
  const accepted = dto.verdict === 'accepted';
  const total = dto.tests_total ?? 0;
  const passed = dto.tests_passed ?? (accepted ? total : 0);
  return {
    accepted,
    verdict: dto.verdict ?? 'unknown',
    verdictLabel: verdictLabel(dto.verdict),
    passed,
    total,
    stoppedAt: accepted ? total : Math.min(total, passed + 1),
    visible: [],
    runtime: dto.time_ms != null ? `${dto.time_ms} ms` : '—',
    memory:
      dto.memory_kb != null ? `${(dto.memory_kb / 1024).toFixed(1)} MB` : '—',
    late: dto.is_late,
  };
}

export const isFailure = (r: object): r is JudgeFailure => 'error' in r;
