import type { Skill, TopicRow } from '../models/skills.types';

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

/** Topics of the level being worked on (the only level the server sends them for). */
export function topicRows(skill: Skill): TopicRow[] {
  return skill.topics.map(tp => ({
    ...tp,
    // a topic can have no problems yet: that isn't "done"
    done: !tp.locked && tp.required > 0 && tp.solved >= tp.required,
  }));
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
