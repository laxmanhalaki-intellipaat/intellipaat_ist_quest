import { coreApi, questApi } from '@services/api/quest';
import type {
  GithubStatus,
  GsocDashboard,
  IcpcOverview,
  Interview,
  MentorReview,
  ProgramDetail,
  ProgramTask,
  ProgramsOverview,
  PullRequest,
  ReviewResponse,
  WeeklyReport,
} from '../models/programs.types';
import { PROGRAM_FAQS } from '../utils/programFaqs';
import {
  continueNote,
  toGithubStatus,
  toGsocDashboard,
  toIcpcOverview,
  toInterview,
  toProgramDetail,
  toProgramStatus,
  toPrograms,
  toProgramTask,
  toPullRequest,
  toReview,
  toWeeklyReport,
} from './programs.mappers';

export type WeeklyReportInput = {
  week: string;
  done: string;
  next: string;
  blockers?: string;
  hours?: number;
};

/** Programs on the IST Quest API (/quest/programs, /quest/icpc, /quest/mentor). */
export const programsApi = {
  /** GET /quest/programs. The FAQs are static copy (no API). */
  async getOverview(): Promise<ProgramsOverview> {
    const res = await questApi.programs();
    const serverTime = res.server_time ?? new Date().toISOString();
    return {
      programs: toPrograms(res.items, serverTime),
      faqs: PROGRAM_FAQS,
      continueNote: continueNote(res.items),
    };
  },
  /**
   * The student's GSoC cohort: GET /quest/programs, then its detail
   * (reviews, PRs, report weeks) and the mentor tasks (GET /quest/mentor).
   */
  async getGsoc(): Promise<GsocDashboard> {
    const res = await questApi.programs();
    const gsoc =
      res.items.find(
        p =>
          p.program === 'gsoc' && toProgramStatus(p.application) === 'enrolled',
      ) ?? res.items.find(p => p.program === 'gsoc');
    if (!gsoc) throw new Error("You're not in an open-source cohort yet.");
    const [detail, mentor] = await Promise.all([
      questApi.program(gsoc.id),
      questApi.mentor().catch(() => null),
    ]);
    return toGsocDashboard(
      gsoc,
      detail,
      mentor,
      res.server_time ?? detail.server_time ?? new Date().toISOString(),
    );
  },
  /** GET /quest/programs/{id} */
  async getProgram(programId: string): Promise<ProgramDetail> {
    return toProgramDetail(await questApi.program(programId));
  },
  /** GET /quest/icpc */
  async getIcpc(): Promise<IcpcOverview> {
    return toIcpcOverview(await questApi.icpc());
  },
  /** GET /me/github */
  async getGithub(): Promise<GithubStatus> {
    return toGithubStatus(await coreApi.github());
  },
  /** POST /me/github/connect → the GitHub page to open (returns to istquest://github) */
  async githubConnectUrl(): Promise<string> {
    return (await coreApi.githubConnect()).authorize_url;
  },
  /** Answers keyed by question index. 409 qst_closed, 422 qst_missing_answers */
  async apply(programId: string, answers: string[]): Promise<void> {
    const body: Record<string, string> = {};
    answers.forEach((a, i) => {
      body[String(i)] = a.trim();
    });
    await questApi.applyProgram(programId, body);
  },
  /** 201 new, 200 edit of the same week. 409 qst_report_locked */
  async submitReport(
    programId: string,
    input: WeeklyReportInput,
  ): Promise<WeeklyReport> {
    const res = await questApi.submitWeeklyReport(programId, input);
    return toWeeklyReport(res.report);
  },
  /** 409 qst_pr_taken, 422 qst_bad_pr_url */
  async addPullRequest(
    programId: string,
    url: string,
    title?: string,
  ): Promise<PullRequest> {
    const res = await questApi.addPullRequest(programId, {
      url: url.trim(),
      ...(title?.trim() ? { title: title.trim() } : {}),
    });
    return toPullRequest(res.pull_request);
  },
  /** text is needed for responded and disputed. 409 qst_review_resolved */
  async respondToReview(
    reviewId: string,
    response: ReviewResponse,
    text?: string,
  ): Promise<MentorReview> {
    const res = await questApi.respondToReview(
      reviewId,
      response,
      text?.trim() || undefined,
    );
    return toReview(res.review);
  },
  /** GET /quest/icpc/cohorts/{id}/interview */
  async getInterview(cohortId: string): Promise<Interview> {
    return toInterview(await questApi.interview(cohortId));
  },
  /** Book or move. 409 qst_slot_full, qst_too_late */
  async bookInterview(cohortId: string, slotId: number): Promise<void> {
    await questApi.bookInterview(cohortId, slotId);
  },
  async cancelInterview(cohortId: string): Promise<void> {
    await questApi.cancelInterview(cohortId);
  },
  /** A mentor task from GET /quest/mentor. */
  /** GET /quest/mentor (the task card) and /quest/mentor/tasks/{id} (its conversation). */
  async getTask(taskId: string): Promise<ProgramTask> {
    const [mentor, detail] = await Promise.all([
      questApi.mentor(),
      /^\d+$/.test(taskId)
        ? questApi.mentorTask(taskId).catch(() => null)
        : Promise.resolve(null),
    ]);
    const task = mentor.tasks.find(t => String(t.id) === taskId);
    if (!task) throw new Error("This task couldn't be found.");
    return toProgramTask(
      task,
      mentor.mentor?.name ?? null,
      detail?.messages ?? [],
    );
  },
  /** POST /quest/mentor/tasks/{id}/messages; returns the task with the new message. */
  async replyTask(taskId: string, text: string): Promise<ProgramTask> {
    const [detail, mentor] = await Promise.all([
      questApi.replyMentorTask(taskId, text),
      questApi.mentor(),
    ]);
    const task = mentor.tasks.find(t => String(t.id) === taskId);
    if (!task) throw new Error("This task couldn't be found.");
    return toProgramTask(task, mentor.mentor?.name ?? null, detail.messages);
  },
};
