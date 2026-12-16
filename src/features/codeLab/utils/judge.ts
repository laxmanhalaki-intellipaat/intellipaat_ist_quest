import type {
  HintRow,
  LabContext,
  LabMode,
  LabProblem,
} from '../models/codeLab.types';

/** Code Lab rules shown in the UI. Running and judging happen on the server. */

export const percent = (n: number, of: number) =>
  of ? Math.round((n / of) * 100) : 0;

/** Locked text of a hint, from the server's release rule. */
function ruleText(h: LabProblem['hints'][number], tried: number): string {
  switch (h.releaseRule) {
    case 'immediate':
      return 'Open now';
    case 'after_attempts': {
      const n = h.releaseAfterAttempts ?? 1;
      return `Opens after ${n} submission${
        n === 1 ? '' : 's'
      } · you have ${tried}`;
    }
    case 'after_solve':
      return 'Opens after you solve it';
    default:
      return 'Locked for now';
  }
}

/**
 * Hints and the editorial as the server released them; `shownUpTo` is the
 * highest step the student has revealed on this device.
 */
export function hintRows(
  problem: Pick<LabProblem, 'hints'>,
  { tried, shownUpTo }: { tried: number; shownUpTo: number },
): HintRow[] {
  return problem.hints.map((h, i) => {
    const open = h.released && !!h.text;
    return {
      key: h.key,
      title: h.title,
      text: h.text ?? '',
      rule: ruleText(h, tried),
      open,
      shown: open && i + 1 <= shownUpTo,
    };
  });
}

/** The route's mode wins (quest, contest); otherwise the server's context. */
export function resolveMode(
  routeMode: 'practice' | 'quest' | 'contest' | undefined,
  problem: { context?: LabContext },
): LabMode {
  if (routeMode === 'contest' || routeMode === 'quest') return routeMode;
  switch (problem.context?.type) {
    case 'assignment':
      return 'assignment';
    case 'contest':
      return 'contest';
    case 'mini_quest':
      return 'quest';
    default:
      return 'practice';
  }
}

export function modeLabel(
  mode: LabMode,
  due?: string,
  { readOnly = false }: { readOnly?: boolean } = {},
): string {
  if (readOnly) {
    switch (mode) {
      case 'quest':
        return 'Daily quest · submit on the web to keep your streak';
      case 'assignment':
        return `Assignment · due ${due ?? 'soon'} · submit on the web`;
      case 'contest':
        return 'Contest · solve it on the web';
      default:
        return 'Read only · solve it on the web';
    }
  }
  switch (mode) {
    case 'quest':
      return 'Daily quest · an accepted Submit keeps your streak';
    case 'assignment':
      return `Assignment · due ${due ?? 'soon'}`;
    case 'contest':
      return 'Contest · hints off · tab switches are noted';
    default:
      return 'Practice · only Submit counts';
  }
}

/**
 * Body of the "Exit the coding platform?" dialog: the main line, plus a note
 * for quests, tasks and contests while the problem is still open.
 */
export function exitMessage(
  mode: LabMode,
  { busy, solved, due }: { busy: boolean; solved: boolean; due?: string },
): { message: string; note: string | null } {
  const message = busy
    ? 'Your submission is still being checked. It will finish and count even if you leave.'
    : solved
    ? 'This problem is solved. Your code and result are saved.'
    : 'Your code is saved as a draft. You can come back and continue any time.';
  const note =
    busy || solved
      ? null
      : {
          practice: null,
          contest: 'The contest timer keeps running while you are away.',
          assignment: `This task is due ${due ?? 'soon'}.`,
          quest: "Only an accepted Submit counts for today's quest.",
        }[mode];
  return { message, note };
}
