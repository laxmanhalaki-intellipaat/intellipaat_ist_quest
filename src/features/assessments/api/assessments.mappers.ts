import type {
  AttemptAnswerDto,
  QuestAssessmentDto,
  QuestAttemptPaperDto,
  QuestAttemptQuestionDto,
} from '@services/api/quest';
import { parseServerDate, toIst } from '@services/api/quest';
import type {
  Assessment,
  AssessmentResult,
  AttemptSession,
  CompletedAssessment,
  Paper,
  PaperQuestion,
} from '../models/assessments.types';

const when = (iso: string) => toIst(iso).format('ddd D MMM, h:mm A');

function duration(min: number): string {
  if (min % 60 === 0 && min >= 60) {
    const h = min / 60;
    return `${h} hour${h > 1 ? 's' : ''}`;
  }
  return `${min} min`;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

function rules(dto: QuestAssessmentDto): string[] {
  return [
    ...(dto.instructions ?? '')
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean),
    dto.duration_minutes
      ? `${dto.duration_minutes} minutes. The timer keeps running even if you close the page.`
      : `No time limit. You can work until ${when(dto.closes_at)} IST.`,
    'Every answer saves as you go.',
    'Lose connection? Come back and you get exactly the same paper.',
    'Tab switches are noted and reviewed by a person.',
    `${
      dto.max_attempts === 1
        ? 'One attempt'
        : `${dto.max_attempts} attempts (${dto.attempts_used} used)`
    }. Results are released by your faculty.`,
  ];
}

/** Still to take: open or upcoming, not done, attempts left. */
export function isTodo(dto: QuestAssessmentDto): boolean {
  return (
    !dto.done &&
    dto.window !== 'closed' &&
    dto.window !== 'cancelled' &&
    dto.attempts_used < Math.max(1, dto.max_attempts)
  );
}

/** GET /quest/assessments item → To do card. */
export function toAssessment(dto: QuestAssessmentDto): Assessment {
  const open = dto.window === 'open';
  return {
    id: String(dto.id),
    title: dto.title,
    kind: dto.category?.trim() || 'Assessment',
    status: open ? 'open' : 'upcoming',
    window: open
      ? `Open until ${when(dto.closes_at)} IST`
      : `${when(dto.opens_at)} IST`,
    meta: [
      dto.duration_minutes ? duration(dto.duration_minutes) : 'No time limit',
      `${plural(dto.sections, 'section')} · ${plural(
        dto.questions,
        'question',
      )}`,
      dto.max_attempts === 1 ? '1 attempt' : `${dto.max_attempts} attempts`,
    ],
    inProgress: dto.in_progress,
    lockedReason: null,
    durationMin: dto.duration_minutes,
    needsCode: !!dto.needs_code,
    rules: rules(dto),
    diagnostic: dto.purpose === 'diagnostic',
  };
}

const pct = (score: number | null, max: number | null) =>
  score != null && max ? Math.round((score / max) * 100) : null;

/** true / false once the server decided; null: a score without a decision. */
function qualifiedOf(state: string | null): boolean | null {
  if (state === 'pass' || state === 'qualified') return true;
  if (state === 'fail' || state === 'not_qualified') return false;
  return null;
}

/** Done, closed or cancelled → Completed row. */
export function toCompleted(dto: QuestAssessmentDto): CompletedAssessment {
  const r = dto.result;
  const date = toIst(r?.submitted_at ?? dto.closes_at).format('D MMM');
  const base = { id: String(dto.id), title: dto.title, date };
  if (dto.window === 'cancelled' && !r?.released) {
    return {
      ...base,
      result: 'Cancelled',
      note: r
        ? 'You submitted this one before it was cancelled'
        : 'You had started this one before it was cancelled',
      tone: 'neutral',
      resultId: null,
    };
  }
  if (!r && !dto.done) {
    return {
      ...base,
      result: 'Missed',
      note: 'The window closed before you took it',
      tone: 'danger',
      resultId: null,
    };
  }
  if (!r?.released || r.result_state === 'pending') {
    return {
      ...base,
      result: 'Result not released yet',
      note: 'Your faculty releases results after checking',
      tone: 'warning',
      resultId: null,
    };
  }
  if (r.result_state === 'withheld') {
    return {
      ...base,
      result: 'Result withheld',
      note: 'Ask your faculty about this result',
      tone: 'warning',
      resultId: null,
    };
  }
  const marks =
    r.score != null && r.max_score != null
      ? `${r.score} of ${r.max_score} marks`
      : '';
  // A diagnostic has no pass or fail (the server still sends "pass").
  if (dto.purpose === 'diagnostic') {
    return {
      ...base,
      result: 'Submitted',
      note: marks,
      tone: 'neutral',
      resultId: null,
    };
  }
  const passed = qualifiedOf(r.result_state);
  const p = pct(r.score, r.max_score);
  const label =
    passed == null ? 'Result released' : passed ? 'Qualified' : 'Not yet';
  return {
    ...base,
    result: `${label}${p != null ? ` · ${p}%` : ''}`,
    note: marks,
    tone: passed == null ? 'neutral' : passed ? 'success' : 'danger',
    resultId: String(dto.id),
  };
}

/** A released result, with the pass mark, topic scores and faculty note. */
export function toResult(dto: QuestAssessmentDto): AssessmentResult | null {
  const r = dto.result;
  if (
    !r?.released ||
    r.result_state === 'pending' ||
    r.result_state === 'withheld'
  )
    return null;
  const qualified = qualifiedOf(r.result_state);
  return {
    id: String(dto.id),
    title: dto.title,
    date: toIst(r.submitted_at ?? dto.closes_at).format('D MMM'),
    score: pct(r.score, r.max_score) ?? 0,
    passMark: r.pass_mark ?? null,
    qualified,
    questions:
      r.score != null && r.max_score != null
        ? `${r.score} of ${r.max_score} marks`
        : `${dto.questions} questions`,
    time: dto.duration_minutes
      ? `${dto.duration_minutes} min paper`
      : 'No time limit',
    topics: (r.by_topic ?? [])
      .filter(t => t.max > 0)
      .map(t => ({ name: t.topic, score: pct(t.score, t.max) ?? 0 })),
    facultyNote: r.faculty_note?.trim() ?? '',
    outcome:
      qualified == null
        ? 'Your faculty has released your score.'
        : qualified
        ? 'Well done. This counts towards your skill level.'
        : 'Review the topics and try the next checkpoint.',
    next:
      qualified !== false
        ? { label: 'Back to Learn', target: 'learn' }
        : { label: 'Practise weak topics', target: 'practice' },
  };
}

/** The only type answered in the app; the rest are answered on the web. */
const ANSWERABLE = new Set(['mcq_single']);

/**
 * "What does this print?\n\nx = 10\nprint(x)" → the question line and the
 * code under it (shown in a monospace box). A question without a blank line
 * has no code.
 */
export function splitQuestion(text: string): {
  text: string;
  code: string | null;
} {
  const at = text.indexOf('\n\n');
  if (at < 0) return { text: text.trim(), code: null };
  const code = text.slice(at + 2).replace(/\s+$/, '');
  return { text: text.slice(0, at).trim(), code: code || null };
}

function toQuestion(q: QuestAttemptQuestionDto): PaperQuestion {
  const options = q.options ?? [];
  return {
    id: String(q.id),
    ...splitQuestion(q.text),
    options: options.map(o => o.text),
    optionKeys: options.map(o => o.key),
    answerable: ANSWERABLE.has(q.type) && options.length > 0,
  };
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function toPaper(
  dto: QuestAttemptPaperDto,
  assessmentId: string,
): Paper {
  const sections: Paper['sections'] = [];
  const questions: PaperQuestion[] = [];
  dto.sections.forEach((sec, i) => {
    const from = questions.length;
    questions.push(...sec.questions.map(toQuestion));
    sections.push({
      letter: LETTERS[i] ?? String(i + 1),
      name: sec.title,
      from,
      to: questions.length,
    });
  });
  return {
    assessmentId,
    title: dto.title,
    durationMin: dto.duration_minutes,
    sections: sections.filter(sec => sec.to > sec.from),
    questions,
    rules: (dto.instructions ?? '')
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean),
  };
}

/**
 * POST /quest/assessments/{id}/attempts or GET …/attempts/{attempt_id} → the
 * attempt. `endsAt` moves to the phone's clock: the server's time decides
 * how much is left, not the phone's.
 */
export function toAttempt(
  dto: QuestAttemptPaperDto,
  assessmentId: string,
  phoneNow = Date.now(),
): AttemptSession {
  const paper = toPaper(dto, assessmentId);
  const serverNow = parseServerDate(dto.server_time) ?? phoneNow;
  const endsAt =
    (parseServerDate(dto.ends_at) ?? serverNow) + (phoneNow - serverNow);
  const answers: Record<number, number> = {};
  paper.questions.forEach((q, i) => {
    const saved = dto.answers?.[q.id];
    const option = typeof saved === 'string' ? q.optionKeys.indexOf(saved) : -1;
    if (option >= 0) answers[i] = option;
  });
  return {
    attemptId: dto.attempt_id,
    paper,
    endsAt,
    submitted: dto.submitted_at != null,
    answers,
  };
}

/** One answer in the server's format: question id → option key. */
export function toServerAnswer(
  q: PaperQuestion,
  option: number | null | undefined,
): Record<string, AttemptAnswerDto> {
  return {
    [String(q.id)]: option == null ? null : q.optionKeys[option] ?? null,
  };
}

/** All answered single-choice questions, for the submit call. */
export function toServerAnswers(
  paper: Paper,
  answers: Record<number, number>,
): Record<string, AttemptAnswerDto> {
  const out: Record<string, AttemptAnswerDto> = {};
  paper.questions.forEach((q, i) => {
    if (q.answerable && answers[i] != null)
      Object.assign(out, toServerAnswer(q, answers[i]));
  });
  return out;
}
