import { coreApi, questApi } from '@services/api/quest';
import type {
  AchievementCategory,
  AchievementDetail,
  AchievementForm,
  Appeal,
  Badge,
  BoardInfo,
  BoardPrivacy,
  Leaderboard,
  Passport,
  PassportEditState,
  PassportProfileForm,
  ProgressOverview,
  XpHistory,
} from '../models/progress.types';
import {
  evidenceDataUri,
  skillsChanged,
  toAchievementCategories,
  toAchievementDetail,
  toClaimBody,
  toProfileBody,
  toSkillsBody,
} from './passport.mappers';
import {
  toAchievements,
  toActivity,
  toContestRows,
  toSkillLevels,
  toWeakTopics,
  type ContestResult,
} from './progress.mappers';
import {
  toAchievementRows,
  toAppeal,
  toBadges,
  toBoardInfo,
  toLeaderboard,
  toPassport,
  toPrivacy,
  toXpHistory,
} from './rewards.mappers';

/** Past contests with the student's analysis (rank, solved); at most 5. */
async function contestResults(): Promise<ContestResult[]> {
  const past = (await questApi.contests('past')).items
    .filter(c => c.registration?.status === 'registered')
    .slice(0, 5);
  return Promise.all(
    past.map(async contest => ({
      contest,
      analysis: await questApi.analysis(contest.id).catch(() => null),
    })),
  );
}

export const progressApi = {
  /**
   * Streak, problems solved, activity, verified levels, weak topics and contest
   * results from the Quest API; XP and badges from ist-core /rewards; the
   * Passport summary and verified achievements from ist-core /passport.
   */
  overview: async (): Promise<ProgressOverview> => {
    const [summary, streak, submissions, mastery, results, rewards, badges] =
      await Promise.all([
        questApi.practiceSummary(),
        questApi.streak(),
        questApi.submissions({ per_page: 100 }),
        questApi.mastery(),
        contestResults().catch(() => []),
        coreApi.rewards(),
        coreApi.badges(),
      ]);
    const [passport, verified] = await Promise.all([
      coreApi.passport().catch(() => null),
      coreApi
        .passportAchievements({ status: 'verified', per_page: 5 })
        .catch(() => null),
    ]);
    return {
      stats: {
        streakDays: streak.current,
        problemsSolved: summary.unique_solved,
        xp: rewards.balance.total_xp,
        badgesEarned: rewards.badges_count,
        badgesTotal: badges.catalogue.length,
      },
      activity: toActivity(streak, submissions.items),
      achievements: verified ? toAchievements(verified.items) : [],
      passportOn: verified !== null,
      skills: toSkillLevels(mastery.skills),
      weakTopics: toWeakTopics(mastery.skills),
      passport: {
        contributions: passport ? toAchievementRows(passport) : [],
        contests: toContestRows(results),
      },
    };
  },
  badges: async (): Promise<Badge[]> => toBadges(await coreApi.badges()),
  /** The boards the student can see (all-IST XP, campus this week, …). */
  boards: async (): Promise<BoardInfo[]> =>
    (await coreApi.leaderboards()).items.map(toBoardInfo),
  leaderboard: async (boardId: string): Promise<Leaderboard> =>
    toLeaderboard(await coreApi.leaderboard(boardId)),
  privacy: async (): Promise<BoardPrivacy> =>
    toPrivacy(await coreApi.privacy()),
  /**
   * Hiding applies straight away; an alias waits for staff approval. Send
   * `alias` only when it changed ("" clears it).
   */
  savePrivacy: async (body: {
    optOut: boolean;
    alias?: string;
  }): Promise<BoardPrivacy> =>
    toPrivacy(
      await coreApi.setPrivacy({
        leaderboard_opt_out: body.optOut,
        ...(body.alias === undefined ? {} : { alias: body.alias }),
      }),
    ),
  /** XP totals, the first 50 XP entries and approved prizes. */
  xpHistory: async (): Promise<XpHistory> => {
    const [me, tx, grants] = await Promise.all([
      coreApi.rewards(),
      coreApi.xpHistory({ per_page: 50 }),
      coreApi.grants().catch(() => ({ items: [] })),
    ]);
    return toXpHistory(me, tx, grants.items);
  },
  /** All my appeals, newest first (contests, assessments, …). */
  appeals: async (): Promise<Appeal[]> => {
    const d = await questApi.appeals();
    return d.items.map(a => toAppeal(a, d.about_options));
  },
  /** /passport/me with the profile, skills, public link and contest results. */
  passport: async (): Promise<Passport> => {
    const [pp, portfolio, results, profile, skills, drafts] =
      await Promise.all([
        coreApi.passport(),
        coreApi.passportPortfolio().catch(() => null),
        contestResults().catch(() => []),
        coreApi.passportProfile().catch(() => null),
        coreApi.passportSkills().catch(() => null),
        coreApi
          .passportAchievements({ status: 'draft', per_page: 20 })
          .then(d => d.items)
          .catch(() => []),
      ]);
    return toPassport(
      pp,
      toContestRows(results),
      portfolio?.public_enabled ? portfolio.public_url : null,
      { profile, skills, portfolio, drafts },
    );
  },
  /** GET /passport/me/achievements/{id}: details, evidence, reviews, history */
  achievement: async (id: string): Promise<AchievementDetail> =>
    toAchievementDetail(await coreApi.passportAchievement(id)),
  // ── Editing (ist-core, same routes as the web app) ──────────────────────

  /** Categories the app can add an achievement in. */
  achievementCategories: async (): Promise<AchievementCategory[]> =>
    toAchievementCategories((await coreApi.passportCategories()).items),
  /** Profile (PATCH /passport/me/profile), then self-reported skills if they changed. */
  saveProfile: async (
    form: PassportProfileForm,
    edit: PassportEditState,
  ): Promise<void> => {
    if (!edit.profile) throw new Error("Your profile couldn't load. Refresh and try again.");
    await coreApi.updatePassportProfile(
      toProfileBody(form, edit.profile.version, edit.profile.portfolio),
    );
    if (skillsChanged(form.skills, edit.selfSkills))
      await coreApi.savePassportSkills(
        toSkillsBody(form.skills, edit.selfSkills),
      );
  },
  /** Public page on / off; returns the public link (null when private). */
  setPublic: async (
    on: boolean,
    portfolio: NonNullable<PassportEditState['portfolio']>,
  ): Promise<string | null> => {
    const d = await coreApi.savePassportPortfolio({
      public_enabled: on,
      slug: portfolio.slug,
      sections: portfolio.sections,
      ...(portfolio.version !== undefined
        ? { expected_version: portfolio.version }
        : {}),
    });
    return d.public_enabled ? d.public_url : null;
  },
  /** A new achievement (a draft); returns its id. */
  createAchievement: async (form: AchievementForm): Promise<string> =>
    String((await coreApi.createPassportAchievement(toClaimBody(form))).id),
  updateAchievement: async (
    id: string,
    form: AchievementForm,
    version: number,
  ): Promise<void> => {
    await coreApi.updatePassportAchievement(id, toClaimBody(form, { version }));
  },
  addEvidenceLink: async (id: string, url: string): Promise<void> => {
    await coreApi.addPassportEvidence(id, { kind: 'url', url: url.trim() });
  },
  removeEvidence: async (id: string, evidenceId: string): Promise<void> => {
    await coreApi.removePassportEvidence(id, evidenceId);
  },
  /** Send to IST for checking (the student has ticked the declaration). */
  submitAchievement: async (id: string, version: number): Promise<void> => {
    await coreApi.submitPassportAchievement(id, version);
  },
  withdrawAchievement: async (id: string): Promise<void> => {
    await coreApi.withdrawPassportAchievement(id);
  },
  requestCorrection: async (id: string, reason: string): Promise<void> => {
    await coreApi.requestPassportCorrection(id, reason.trim());
  },
  /** An uploaded evidence file as a data: URI for the in-app viewer. */
  evidenceFile: async (
    evidenceId: string,
  ): Promise<{ uri: string; mime: string; fileName: string }> => {
    const f = await coreApi.passportEvidenceFile(evidenceId);
    return { uri: evidenceDataUri(f), mime: f.mime, fileName: f.file_name };
  },
};
