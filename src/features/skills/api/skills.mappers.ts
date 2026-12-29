import type {
  QuestDiagnosticStateDto,
  QuestSkillDto,
} from '@services/api/quest';
import { toIst } from '@services/api/quest';
import type {
  Diagnostic,
  Gate,
  Skill,
  UnlockOrder,
} from '../models/skills.types';

/** Skill swatches, in order (prototype data colours). */
const COLORS = [
  '#6C61C9',
  '#DD672A',
  '#1E9E63',
  '#2F7FD8',
  '#C4467A',
  '#B8860B',
];

const SMALL = new Set(['and', '&', 'of', 'the', 'for', 'in', 'with']);

/** "Data Structures and Algorithms" → "DSA"; short titles stay as they are. */
export function shortName(title: string): string {
  if (title.length <= 16) return title;
  const letters = title
    .split(/\s+/)
    .filter(w => w && !SMALL.has(w.toLowerCase()))
    .map(w => w[0].toUpperCase())
    .join('');
  return letters.length >= 2 ? letters : title;
}

const ORDER: Record<string, UnlockOrder> = {
  SEQUENTIAL: 'inOrder',
  HYBRID: 'mixed',
};

const STEP_HELP: Record<string, string> = {
  problem_count:
    'Solve the required practice problems for this level in Code Lab.',
  manual: 'Your faculty checks this and marks it done.',
  viva: 'Explain your work to your faculty in a short conversation.',
  project: 'Your faculty reviews one small project.',
  practical: 'A hands-on task checked by your faculty.',
};

type StepDto = NonNullable<QuestSkillDto['focus']>['steps'][number];

function toGate(step: StepDto): Gate {
  const count =
    step.type === 'problem_count' && step.need != null
      ? `${Math.min(step.value ?? 0, step.need)} of ${step.need} solved`
      : null;
  return {
    title: step.title,
    status: step.met ? 'done' : 'now',
    detail: step.met
      ? 'Done'
      : count ?? (step.mandatory ? 'To do' : 'Optional'),
    help: STEP_HELP[step.type] ?? 'Your faculty verifies this step.',
  };
}

/** Status words of the web app's "About this goal" card. */
const GOAL_STATUS: Record<string, string> = {
  no_target: 'No goal set',
  on_track: 'On track',
  at_risk: 'At risk',
  overdue: 'Overdue',
  met: 'Goal reached',
  exempt: 'Exempt',
};

const TARGET_STATE: Record<string, string> = {
  at_risk: 'at risk',
  on_track: 'on track',
  met: 'met',
  missed: 'missed',
};

/** GET /quest/mastery skill → the Learn screen's skill. */
export function toSkill(dto: QuestSkillDto, index: number): Skill {
  const level = Math.max(0, dto.current_level);
  const goal = dto.target_level ?? level;
  const focus = dto.focus;
  const steps = focus?.steps ?? [];
  const pending = steps.filter(s => s.mandatory && !s.met);
  const due = dto.target_due_at
    ? toIst(dto.target_due_at).format('D MMM')
    : null;
  const state = dto.target_state ? TARGET_STATE[dto.target_state] : null;

  let next: string;
  let left: string;
  if (!focus) {
    next = 'All levels verified';
    left = 'Nothing left to verify';
  } else if (pending.length) {
    next = pending[0].title;
    left = `${pending.length} step${pending.length > 1 ? 's' : ''} left for L${
      focus.level_no
    }`;
  } else {
    next = `L${focus.level_no} steps done`;
    left = 'Waiting for your faculty to verify the level';
  }
  if (level >= goal && focus) left = 'Semester goal reached';

  return {
    id: dto.key,
    name: shortName(dto.title),
    fullName: dto.title,
    level,
    goal,
    color: COLORS[index % COLORS.length],
    next,
    left,
    // the first topic with an unsolved problem ("Practise" on the next step)
    practiceProblemId: String(
      focus?.topics.find(t => t.practice_problem_id)?.practice_problem_id ?? '',
    ),
    suggestedLevel: dto.suggested_level ?? null,
    levelNames: dto.levels
      .slice()
      .sort((a, b) => a.level_no - b.level_no)
      .map(l => l.label),
    steps: steps.map(toGate),
    topics: (focus?.topics ?? []).map(t => ({
      name: t.title,
      solved: Math.min(t.solved, t.problems),
      required: t.problems,
      locked: false,
      practiceProblemId: t.practice_problem_id
        ? String(t.practice_problem_id)
        : '',
    })),
    progressPct: Math.round(focus?.pct ?? dto.next_level_pct ?? 0),
    progressNote: [
      due && goal > level ? `Goal L${goal} by ${due}` : null,
      state && goal > level ? state[0].toUpperCase() + state.slice(1) : null,
    ]
      .filter(Boolean)
      .join(' · '),
    goalInfo: {
      goal: dto.exempt
        ? 'Exempt'
        : dto.target_level
        ? `L${dto.target_level} ${
            dto.levels.find(l => l.level_no === dto.target_level)?.label ??
            `Level ${dto.target_level}`
          }`
        : 'Not set',
      due: dto.target_due_at
        ? toIst(dto.target_due_at).format('D MMM YYYY')
        : null,
      status: GOAL_STATUS[dto.target_state ?? 'no_target'] ?? 'No goal set',
    },
    unlockOrder: ORDER[dto.model] ?? 'anyOrder',
    // no API lists what a skill unlocks yet
    unlocks: [],
  };
}

const BLOCKED: Record<string, string> = {
  no_attempts_left: 'You have used your attempt at this check.',
  qst_no_attempts_left: 'You have used your attempt at this check.',
  qst_not_open: 'This check has not opened yet.',
  qst_closed: 'This check has closed.',
};

/** "2:17" between two server times; null when they make no sense. */
function duration(from: string, to: string): string | null {
  const s = Math.round((Date.parse(to) - Date.parse(from)) / 1000);
  return s > 0
    ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
    : null;
}

/** GET /quest/diagnostic (+ mastery for skill keys and level names) → the screen's state. */
export function toDiagnostic(
  dto: QuestDiagnosticStateDto,
  mastery: QuestSkillDto[] = [],
): Diagnostic {
  const d = dto.diagnostic;
  const skillOf = (id: number) => mastery.find(m => m.id === id);
  const suggestions = dto.results.map(r => {
    const m = skillOf(r.skill_id);
    const name =
      r.skill ||
      d?.skills.find(x => x.id === r.skill_id)?.name ||
      (m ? shortName(m.title) : 'Skill');
    const level = r.suggested_level;
    const tested = (r.levels ?? []).filter(l => l.max > 0);
    return {
      skillId: m?.key ?? null,
      skill: name,
      level,
      levelLabel:
        r.level_label ??
        m?.levels.find(l => l.level_no === level)?.label ??
        null,
      score: tested.reduce((n, l) => n + l.score, 0),
      maxScore: tested.reduce((n, l) => n + l.max, 0),
      toImprove: tested.filter(l => !l.passed).map(l => l.level),
      goal: m?.target_level ?? null,
      detail: tested.map(l => `L${l.level} ${l.score}/${l.max}`).join(' · '),
      confidenceNote:
        r.confidence && r.confidence !== 'high'
          ? `${r.confidence[0].toUpperCase()}${r.confidence.slice(
              1,
            )} confidence${r.partial ? ', not every level was tested' : ''}`
          : r.partial
          ? 'Not every level was tested'
          : null,
    };
  });
  const day = (iso: string) => toIst(iso).format('D MMM YYYY');
  let state: Diagnostic['state'];
  if (d?.attempt && !d.attempt.submitted_at) state = 'running';
  else if (suggestions.length || d?.attempt?.submitted_at) state = 'done';
  else if (!d) state = 'none';
  else if (d.window === 'upcoming') state = 'notOpen';
  else if (d.window === 'closed') state = 'closed';
  else if (!d.can_start) state = 'blocked';
  else state = 'open';
  return {
    state,
    assessmentId: d ? String(d.instance_id) : null,
    title: d?.title ?? 'Find my level',
    instructions: (d?.instructions ?? '')
      .split(/\n+/)
      .map(x => x.trim())
      .filter(Boolean),
    durationMinutes: d?.duration_minutes ?? 0,
    questions: d?.questions ?? 0,
    maxAttempts: d?.max_attempts ?? 1,
    skills: d?.skills.map(x => x.name) ?? [],
    windowLabel: !d
      ? ''
      : d.window === 'upcoming'
      ? `Opens ${day(d.opens_at)}`
      : `Open until ${day(d.closes_at)}`,
    blockedMessage: d?.blocked_reason
      ? BLOCKED[d.blocked_reason] ?? "You can't take this check right now."
      : null,
    suggestions,
    // results are the latest per skill, so they can come from an older attempt
    timeTaken:
      d?.attempt?.submitted_at &&
      dto.results.every(r => r.attempt_id === d.attempt?.id)
        ? duration(d.attempt.started_at, d.attempt.submitted_at)
        : null,
    canRetake: !!d?.can_start,
  };
}
