import type {
  Gate,
  Skill,
  TopicRow,
  UnlockOrder,
} from '../models/skills.types';

/** L1 – L6 names (prototype `LV`). */
export const LEVELS = [
  'Foundation',
  'Practitioner',
  'Intermediate',
  'Advanced',
  'Expert',
  'Mastery',
] as const;

export const MAX_LEVEL = LEVELS.length;

/** Name of level `level` (1-based): the server's label, else the prototype's. */
export const levelName = (skill: Skill | null | undefined, level: number) =>
  skill?.levelNames?.[level - 1] ?? LEVELS[level - 1] ?? '';

export const levelLabel = (level: number, skill?: Skill) =>
  level >= 1 && level <= MAX_LEVEL
    ? `L${level} ${levelName(skill, level)}`
    : 'Not started';

/** The level being worked on (1 above verified). MAX_LEVEL + 1 once all are verified. */
export const currentLevel = (skill: Skill) => skill.level + 1;

/** Level selected by default in the stepper. */
export const defaultSelected = (skill: Skill) =>
  Math.min(currentLevel(skill), MAX_LEVEL);

export type LevelState = 'verified' | 'current' | 'locked';

export function levelState(skill: Skill, level: number): LevelState {
  if (level <= skill.level) return 'verified';
  return level === currentLevel(skill) ? 'current' : 'locked';
}

/** The 4 steps to verify level `sel` (prototype `gates`). */
export function levelGates(skill: Skill, sel: number): Gate[] {
  const verified = skill.level >= sel;
  const isCurrent = sel === currentLevel(skill);
  if (isCurrent && skill.steps?.length) return skill.steps;
  const quizDone = verified || (isCurrent && !!skill.gates.quizPassedOn);
  return [
    {
      title: 'Practice the topics',
      status: verified ? 'done' : isCurrent ? 'now' : 'locked',
      detail: verified
        ? 'Done'
        : isCurrent
        ? skill.gates.practiceProgress ?? 'Keep going on the topics below'
        : `Opens after L${sel - 1}`,
      help: 'Solve the required problems for each topic. Optional ones help but are not needed.',
    },
    {
      title: 'Pass the topic quiz',
      status: quizDone ? 'done' : 'locked',
      detail: verified
        ? 'Passed'
        : quizDone
        ? `Passed on ${skill.gates.quizPassedOn}`
        : 'After practice',
      help: 'A short quiz to check you understood each topic.',
    },
    {
      title: 'Pass the level test',
      status: verified ? 'done' : 'locked',
      detail: verified ? 'Passed' : 'Unlocks after practice',
      help: 'A timed test in Code Lab. You can retake it up to 3 times a semester.',
    },
    {
      title: 'Project review by faculty',
      status: verified ? 'done' : 'locked',
      detail: verified ? 'Approved' : 'After the level test',
      help: 'Your faculty reviews one small project. Then the level is verified.',
    },
  ];
}

/** Topics as shown for the selected level. */
export function topicRows(skill: Skill, sel: number): TopicRow[] {
  const verified = sel <= skill.level;
  const isCurrent = sel === currentLevel(skill);
  return skill.topics.map(tp => {
    const shown = verified ? tp.required : isCurrent ? tp.solved : 0;
    const lockedForLevel =
      sel > currentLevel(skill) || (tp.locked && isCurrent);
    return {
      ...tp,
      shown,
      done: !lockedForLevel && shown >= tp.required,
      lockedForLevel,
    };
  });
}

export type NextStep = {
  title: string;
  text: string;
  action: 'practise' | 'verified' | 'goToCurrent';
};

export function nextStep(skill: Skill, sel: number): NextStep {
  if (sel <= skill.level) {
    return {
      title: `L${sel} is verified`,
      text: 'Nice! Review topics any time.',
      action: 'verified',
    };
  }
  if (sel === currentLevel(skill)) {
    return { title: skill.next, text: skill.left, action: 'practise' };
  }
  return {
    title: `Finish L${currentLevel(skill)} first`,
    text: 'Each level opens after the one before it.',
    action: 'goToCurrent',
  };
}

export const UNLOCK_ORDER: Record<
  UnlockOrder,
  { label: string; note: string }
> = {
  mixed: {
    label: 'Mixed',
    note: 'Practise in order, but you may try a higher level test once its practice is done.',
  },
  inOrder: {
    label: 'In order',
    note: 'Levels open one after another: finish one level to start the next.',
  },
  anyOrder: {
    label: 'Test any time',
    note: 'You may take any level test when you feel ready.',
  },
};
