import type {
  PassportAchievementDto,
  QuestContestAnalysisDto,
  QuestContestDto,
  QuestMetricsDto,
  QuestStreakDto,
  QuestSubmissionDto,
} from '@services/api/quest';
import { toIst } from '@services/api/quest';
import type { Achievement, PassportRow } from '../models/progress.types';

const dayKey = (iso: string) => toIst(iso).format('YYYY-MM-DD');

/**
 * The 140-day heatmap (oldest first): 100 = an accepted solution that day,
 * 60 = the streak counted the day, 30 = submitted without an accept, 0 = none.
 */
export function toActivity(
  streak: QuestStreakDto,
  submissions: QuestSubmissionDto[],
  days = 140,
): number[] {
  const level: Record<string, number> = {};
  const bump = (key: string, v: number) => {
    level[key] = Math.max(level[key] ?? 0, v);
  };
  streak.calendar.forEach(d => {
    if (d.state === 'qualified') bump(d.date, 60);
  });
  if (streak.qualified_today) bump(streak.today, 60);
  submissions.forEach(s =>
    bump(dayKey(s.submitted_at), s.verdict === 'accepted' ? 100 : 30),
  );
  const today = toIst(`${streak.today}T12:00:00+05:30`);
  return Array.from({ length: days }, (_, i) => {
    const key = today.subtract(days - 1 - i, 'day').format('YYYY-MM-DD');
    return level[key] ?? 0;
  });
}

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

export type ContestResult = {
  contest: QuestContestDto;
  analysis: QuestContestAnalysisDto | null;
};

/** Past contests the student took part in → Passport "Contest results" rows. */
export function toContestRows(results: ContestResult[]): PassportRow[] {
  return results
    .filter(r => r.contest.registration?.status === 'registered')
    .map(({ contest, analysis }) => {
      const final = contest.phase === 'final';
      const rank = analysis?.result?.rank ?? null;
      const place = rank
        ? `${ordinal(rank)} of ${contest.registered_count}`
        : `${analysis?.result?.solved ?? 0} solved`;
      return {
        id: `contest-${contest.id}`,
        title: contest.title,
        detail: final ? `${place} · final` : `${place} · added when final`,
        date: final ? toIst(contest.ends_at).format('D MMM') : '',
        pending: !final,
      };
    });
}

/**
 * Progress "Verified achievements": the newest verified Passport items
 * (GET /passport/me/achievements?status=verified&per_page=5), like the web:
 * title, then "issuer (or source) · verified 2 Dec 2026".
 */
export function toAchievements(items: PassportAchievementDto[]): Achievement[] {
  return items
    .filter(a => a.status === 'verified')
    .map(a => ({
      id: String(a.id),
      title: a.title,
      date: [
        a.issuer ?? a.source_label,
        a.verified_at
          ? `verified ${toIst(a.verified_at).format('D MMM YYYY')}`
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }));
}

export const solvedCount = (m: QuestMetricsDto) => m.unique_solved;
