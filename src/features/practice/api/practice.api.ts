import { ApiError, errorCode } from '@services/api';
import {
  parseServerDate,
  lpApi,
  questApi,
  type ProblemsQuery,
  type QuestProblemListItemDto,
} from '@services/api/quest';
import type {
  AssignmentItem,
  PracticeOverview,
  ProblemSet,
  ProblemSort,
  SkillOption,
  SubmissionDetail,
  SubmissionPage,
  TopicCardData,
  TopicDetail,
  TopicSet,
} from '../models/practice.types';
import {
  toAssignmentDetail,
  toAssignmentItems,
  toPracticeOverview,
  toQuestDetail,
  toSubmissionDetail,
  toSubmissionItem,
  toTopicCard,
  toTopicDetail,
  toTopicSet,
} from './practice.mappers';

const PAGE = 100;
/** submissions loaded at a time, as on the web */
const SUBMISSIONS_PAGE = 25;

/** Every page of GET /quest/problems (max 100 a page). */
async function allProblems(
  q: Pick<ProblemsQuery, 'skill' | 'sort'> = {},
): Promise<QuestProblemListItemDto[]> {
  const first = await questApi.problems({ ...q, page: 1, per_page: PAGE });
  const items = [...first.items];
  const pages = Math.ceil(first.total / PAGE);
  for (let page = 2; page <= pages; page++) {
    items.push(
      ...(await questApi.problems({ ...q, page, per_page: PAGE })).items,
    );
  }
  return items;
}

/**
 * GET /quest/mini-quests, or null when the server has no such route (seen
 * 31 Dec 2026). Any other failure still throws, so saved quests aren't lost to
 * a network error.
 */
const miniQuestsIfAny = () =>
  questApi.miniQuests().catch(e => {
    if (errorCode(e) === 'rest_no_route') return null;
    throw e;
  });

export const practiceApi = {
  /**
   * GET /quest/problems + /quest/mini-quests + /quest/streak + /quest/home
   * (assignments for "For you", the same source as the web's Practice page).
   */
  async getOverview(): Promise<PracticeOverview> {
    const [problems, mini, streak, home] = await Promise.all([
      allProblems(),
      miniQuestsIfAny(),
      questApi.streak(),
      questApi.home().catch(() => null),
    ]);
    return toPracticeOverview({
      problems,
      miniQuests: mini?.items ?? [],
      streak,
      assignments: home?.assignments ?? [],
      now:
        parseServerDate(mini?.server_time ?? home?.server_time) ?? Date.now(),
    });
  },
  /** GET /lp/paths: the Skill filter's options (the web lists the same paths) */
  async getSkills(): Promise<SkillOption[]> {
    const { paths } = await lpApi.paths();
    return paths.map(p => ({ id: String(p.id), name: p.name }));
  },
  /** GET /quest/problems?skill=&sort=: matching problem ids, in order */
  async getProblemIds(skillId: string, sort: ProblemSort): Promise<string[]> {
    const items = await allProblems({
      skill: skillId || undefined,
      sort: sort || undefined,
    });
    return items.map(p => String(p.id));
  },
  /** GET /quest/mini-quests/{occurrenceId}: the quest overview with its problems */
  async getQuest(questId: string): Promise<ProblemSet> {
    return toQuestDetail(await questApi.miniQuest(questId));
  },
  /** GET /quest/topics: the Topics tab */
  async getTopics(): Promise<TopicCardData[]> {
    return (await questApi.topics()).items.map(toTopicCard);
  },
  /** GET /quest/topics/{id}: a topic with its problem sets */
  async getTopic(topicId: string): Promise<TopicDetail> {
    return toTopicDetail(await questApi.topic(topicId));
  },
  /** GET /quest/topics/{id}/sets/{setId}: the problems of one set */
  async getTopicSet(topicId: string, setId: string): Promise<TopicSet> {
    return toTopicSet(await questApi.topicSet(topicId, setId));
  },
  /** GET /quest/assignments: the Assignments tab */
  async getAssignments(): Promise<AssignmentItem[]> {
    return toAssignmentItems((await questApi.assignments()).items, Date.now());
  },
  /** GET /quest/submissions: the first `pages` pages, newest first */
  async getSubmissions(pages: number): Promise<SubmissionPage> {
    const got = await Promise.all(
      Array.from({ length: pages }, (_, i) =>
        questApi.submissions({ page: i + 1, per_page: SUBMISSIONS_PAGE }),
      ),
    );
    // a submission sent between two pages shifts the rest: keep each one once
    const byId = new Map(got.flatMap(p => p.items).map(s => [s.id, s]));
    return {
      items: [...byId.values()].map(toSubmissionItem),
      total: got[0].total,
    };
  },
  /** GET /quest/submissions/{id}: one submission with its code */
  async getSubmission(submissionId: string): Promise<SubmissionDetail> {
    return toSubmissionDetail(await questApi.submission(submissionId));
  },
  /**
   * How to open a submission's problem now: in the quest, contest or assignment
   * it was submitted to, or for practice when the server no longer has that
   * (e.g. a daily quest that is over).
   */
  async reopenable(
    problem: SubmissionDetail['problem'],
  ): Promise<SubmissionDetail['problem']> {
    const { problemId, questId, contestId, assignmentId } = problem;
    const contextId = questId ?? contestId ?? assignmentId;
    if (!contextId) return problem;
    try {
      await questApi.problem(problemId, {
        context_type: questId
          ? 'mini_quest'
          : contestId
          ? 'contest'
          : 'assignment',
        context_id: Number(contextId),
      });
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 403))
        return { problemId };
      // no connection etc.: Code Lab shows the error and a retry
    }
    return problem;
  },
  /** GET /quest/assignments/{id}: the task overview with its problems */
  async getAssignment(assignmentId: string): Promise<ProblemSet> {
    return toAssignmentDetail(
      await questApi.assignment(assignmentId),
      Date.now(),
    );
  },
  /** POST (save) / DELETE (unsave) /quest/problems/{id}/bookmark */
  async setBookmark(problemId: string, saved: boolean): Promise<void> {
    await questApi.bookmark(problemId, saved);
  },
};
