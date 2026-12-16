import { ApiError } from '@services/api';
import { questApi } from '@services/api/quest';
import type {
  Assessment,
  AssessmentResult,
  AttemptSession,
  CompletedAssessment,
  Paper,
  PaperQuestion,
} from '../models/assessments.types';
import {
  isTodo,
  toAssessment,
  toAttempt,
  toCompleted,
  toResult,
  toServerAnswer,
  toServerAnswers,
} from './assessments.mappers';

const notFound = (what: string) =>
  new ApiError(`${what} not found`, 'notFound');

const list = async () => (await questApi.assessments()).items;

export const assessmentsApi = {
  /** GET /quest/assessments: open and upcoming papers. */
  todo: async (): Promise<Assessment[]> =>
    (await list()).filter(isTodo).map(toAssessment),
  /** GET /quest/assessments: taken, missed and closed papers. */
  completed: async (): Promise<CompletedAssessment[]> =>
    (await list()).filter(a => !isTodo(a)).map(toCompleted),
  /** The released result from GET /quest/assessments. */
  result: async (id: string): Promise<AssessmentResult> => {
    const dto = (await list()).find(a => String(a.id) === id);
    const r = dto ? toResult(dto) : null;
    if (!r) throw notFound('Result');
    return r;
  },
  /**
   * POST /quest/assessments/{id}/attempts: starts an attempt, or resumes the
   * open one. Throws the server's reason (not open yet, no attempts left…).
   */
  start: async (assessmentId: string): Promise<AttemptSession> =>
    toAttempt(await questApi.startAttempt(assessmentId), assessmentId),
  /**
   * POST /quest/diagnostic ("Find my level"): starts or resumes the open
   * diagnostic. The paper is keyed by its assessment (instance) id.
   */
  startDiagnostic: async (): Promise<{
    assessmentId: string;
    session: AttemptSession;
  }> => {
    const dto = await questApi.startDiagnostic();
    const assessmentId = String(dto.instance_id);
    return { assessmentId, session: toAttempt(dto, assessmentId) };
  },
  /** GET /quest/assessments/attempts/{attempt_id}: paper, saved answers, time. */
  attempt: async (
    assessmentId: string,
    attemptId: number,
  ): Promise<AttemptSession> =>
    toAttempt(await questApi.attempt(attemptId), assessmentId),
  /** PUT …/answers with the one answer that changed (autosave). */
  saveAnswer: async (
    attemptId: number,
    question: PaperQuestion,
    option: number | null,
  ): Promise<void> => {
    await questApi.saveAnswers(attemptId, toServerAnswer(question, option));
  },
  /**
   * POST …/submit with every answer, so answers whose autosave failed still
   * count. Without the paper (it didn't load) the saved answers are submitted.
   */
  submit: async (
    attemptId: number,
    paper: Paper | null,
    answers: Record<number, number>,
  ): Promise<{ released: boolean }> => {
    const res = await questApi.submitAttempt(
      attemptId,
      paper ? toServerAnswers(paper, answers) : undefined,
    );
    return { released: res.released };
  },
};
