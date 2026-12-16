import { ApiError } from '@services/api';
import {
  pollUntil,
  questApi,
  type QuestContext,
  type QuestDraftDto,
  type QuestSubmissionDto,
} from '@services/api/quest';
import type {
  LabProblem,
  Language,
  RunResult,
  SubmitResult,
} from '../models/codeLab.types';
import {
  isFailure,
  toProblem,
  toRunResult,
  toSubmitResult,
  type JudgeFailure,
} from './codeLab.mappers';

/** Context params for the problem, draft, run and submit calls. */
export type LabCtx = Partial<QuestContext> | undefined;

/** How long a run / a submission is polled before giving up (the judge may be busy). */
const RUN_TIMEOUT_MS = 60_000;
const SUBMIT_TIMEOUT_MS = 120_000;

/** 8–80 chars, new for each Submit (reused only to retry the same one). */
export function newIdempotencyKey(problemId: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `lab-${problemId}-${Date.now().toString(36)}-${rand}`.slice(0, 80);
}

const isNetwork = (e: unknown) =>
  e instanceof ApiError && (e.kind === 'network' || e.kind === 'timeout');

export const codeLabApi = {
  /** GET /quest/problems/{ref} + the student's submissions of it (best effort). */
  async getProblem(ref: string, ctx?: LabCtx): Promise<LabProblem> {
    const dto = await questApi.problem(ref, ctx);
    const subs = await questApi
      .submissions({ problem_id: dto.id, per_page: 50 })
      .then(r => r.items)
      .catch(() => []);
    return toProblem(dto, subs);
  },

  /** GET /quest/drafts: the saved code, or the starter when nothing is saved. */
  getDraft(
    problemId: string,
    language: Language,
    ctx?: LabCtx,
  ): Promise<QuestDraftDto> {
    return questApi.draft({
      problem_id: Number(problemId),
      runtime: language,
      ...ctx,
    });
  },

  /** PUT /quest/drafts; throws ApiError code qst_conflict (409) when another device saved first. */
  saveDraft(
    problemId: string,
    language: Language,
    code: string,
    revision: number,
    ctx?: LabCtx,
  ): Promise<{ revision: number; saved_at: string }> {
    return questApi.saveDraft({
      problem_id: Number(problemId),
      runtime: language,
      code,
      revision,
      ...ctx,
    });
  },

  /** POST /quest/runs, then polls until done / error. Never graded. */
  async run(
    problem: LabProblem,
    req: { language: Language; code: string; input?: string | null },
    ctx?: LabCtx,
  ): Promise<RunResult | JudgeFailure> {
    const custom = req.input != null;
    const queued = await questApi.run({
      problem_id: Number(problem.id),
      runtime: req.language,
      code: req.code,
      ...(custom ? { custom_input: req.input ?? '' } : {}),
      ...ctx,
    });
    const run = await pollUntil(
      () => questApi.runResult(queued.id),
      r => r.status === 'done' || r.status === 'error',
      { timeoutMs: RUN_TIMEOUT_MS },
    );
    return toRunResult(run, problem, custom);
  },

  /**
   * POST /quest/submissions (one retry with the same idempotency key after a
   * network error), then polls until judged / error / cancelled.
   * `onProgress` gets each poll, for the "Checking test k of n" view.
   */
  async submit(
    problem: LabProblem,
    req: { language: Language; code: string },
    ctx?: LabCtx,
    onProgress?: (s: QuestSubmissionDto) => void,
  ): Promise<SubmitResult | JudgeFailure> {
    const body = {
      problem_id: Number(problem.id),
      runtime: req.language,
      code: req.code,
      idempotency_key: newIdempotencyKey(problem.id),
      ...ctx,
    };
    let queued: QuestSubmissionDto;
    try {
      queued = await questApi.submit(body);
    } catch (e) {
      if (!isNetwork(e)) throw e;
      queued = await questApi.submit(body); // same key: never a double submit
    }
    const done = (s: QuestSubmissionDto) =>
      s.status === 'judged' || s.status === 'error' || s.status === 'cancelled';
    const final = done(queued)
      ? queued
      : await pollUntil(
          async () => {
            const s = await questApi.submission(queued.id);
            onProgress?.(s);
            return s;
          },
          done,
          { timeoutMs: SUBMIT_TIMEOUT_MS },
        );
    return toSubmitResult(final);
  },

  /** "Next problem": the first unsolved problem other than this one, or null. */
  async nextProblemId(currentId: string): Promise<string | null> {
    const pick = async (status: 'unsolved' | 'attempted') =>
      (await questApi.problems({ status, per_page: 20 })).items.find(
        p => String(p.id) !== currentId,
      );
    const next = (await pick('unsolved')) ?? (await pick('attempted'));
    return next ? String(next.id) : null;
  },
};

export { isFailure };
