import type { MentorThread, ThreadStatus } from '../models/mentor.types';

/** TST: label + .dst colour (or / pu / rd / gr / am). */
export const THREAD_STATUS: Record<
  ThreadStatus,
  { label: string; color: 'or' | 'pu' | 'rd' | 'gr' | 'am' }
> = {
  todo: { label: 'To do', color: 'or' },
  review: { label: 'In review', color: 'pu' },
  changes: { label: 'Changes asked', color: 'rd' },
  done: { label: 'Done', color: 'gr' },
  waiting: { label: 'Waiting for reply', color: 'am' },
  answered: { label: 'Answered', color: 'pu' },
  solved: { label: 'Solved', color: 'gr' },
};

export const isClosed = (t: MentorThread) =>
  t.status === 'done' || t.status === 'solved';

/**
 * Counts on the Tasks / Questions tabs, as on the web: tasks waiting for the
 * student (not in review or done), and questions with a new reply.
 */
export function openCounts(threads: MentorThread[]) {
  return {
    tasks: threads.filter(
      t => t.type === 'task' && !isClosed(t) && t.status !== 'review',
    ).length,
    questions: threads.filter(t => t.type === 'question' && t.unread).length,
  };
}

/** Footer action under the reply box (prototype dthread). */
export type ThreadFooter =
  | { kind: 'markSolved' }
  | { kind: 'submit' }
  | { kind: 'note'; text: string }
  | null;

export function threadFooter(
  t: MentorThread,
  mentorFirstName: string,
): ThreadFooter {
  if (t.status === 'answered') return { kind: 'markSolved' };
  if (t.type === 'task' && !t.problemId && t.canSubmit)
    return { kind: 'submit' };
  if (t.type === 'task' && t.problemId)
    return {
      kind: 'note',
      text: 'This task completes when your solution is accepted.',
    };
  if (t.status === 'review')
    return { kind: 'note', text: `Waiting for ${mentorFirstName}'s review` };
  return null;
}

/** A new general question's title: its first 42 characters (prototype dsend). */
export const questionTitle = (text: string) =>
  text.length > 42 ? `${text.slice(0, 42)}...` : text;
