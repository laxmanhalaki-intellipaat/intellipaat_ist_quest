import { questApi } from '@services/api/quest';
import type { MentorOverview, MentorThread } from '../models/mentor.types';
import {
  toMentorOverview,
  toQuestionThread,
  toTaskThread,
} from './mentor.mappers';

const URL_RE = /https?:\/\/\S+/i;

/**
 * A task sent for review from the reply box: the text is the note, and the
 * first web link in it (if any) is sent as the link.
 */
export function toTaskSubmission(text: string): {
  note?: string;
  link?: string;
} {
  const link = text.match(URL_RE)?.[0].replace(/[.,)]+$/, '');
  const note = text.trim();
  return { ...(note ? { note } : {}), ...(link ? { link } : {}) };
}

export const mentorApi = {
  /** GET /quest/mentor: mentor, tasks with reviews, questions. */
  getOverview: async (): Promise<MentorOverview> =>
    toMentorOverview(await questApi.mentor()),
  /** The full conversation of a task or question. */
  getThread: async (t: Pick<MentorThread, 'type' | 'serverId'>) =>
    t.type === 'task'
      ? toTaskThread(await questApi.mentorTask(t.serverId))
      : toQuestionThread(await questApi.mentorQuestion(t.serverId)),
  /** POST /quest/mentor/questions/{id}/read */
  markRead: async (questionId: number): Promise<void> => {
    await questApi.markMentorRead(questionId);
  },
  /** A reply on a question, or a message about a task. */
  reply: async (
    t: Pick<MentorThread, 'type' | 'serverId'>,
    text: string,
  ): Promise<MentorThread> =>
    t.type === 'task'
      ? toTaskThread(await questApi.replyMentorTask(t.serverId, text))
      : toQuestionThread(await questApi.replyMentor(t.serverId, text)),
  /** A new general question (the subject is its first line, shortened). */
  ask: async (subject: string, text: string): Promise<MentorThread> =>
    toQuestionThread(
      await questApi.askMentor({ subject, body: text, context: 'general' }),
    ),
  setSolved: async (questionId: number, solved: boolean) =>
    toQuestionThread(
      await questApi.setMentorQuestionStatus(
        questionId,
        solved ? 'resolve' : 'reopen',
      ),
    ),
  /** POST /quest/mentor/tasks/{id}/submit: a new version for review. */
  submitTask: async (taskId: number, text: string): Promise<MentorThread> =>
    toTaskThread(
      await questApi.submitMentorTask(taskId, toTaskSubmission(text)),
    ),
};
