import type {
  LpBadgeProgressDto,
  LpDashboardDto,
  LpExerciseDto,
  LpExerciseSummaryDto,
  LpJourneyDto,
  LpLeaderboardDto,
  LpLedgerDto,
  LpLockStateDto,
  LpPathsDto,
  LpQuizDto,
  LpSubjectDto,
  LpSubjectSummaryDto,
} from '@services/api/quest';
import { toIst } from '@services/api/quest';
import { decodeHtmlEntities } from '@utils/string';
import type {
  LpBoard,
  LpContentBlock,
  LpExercise,
  LpExerciseRow,
  LpExerciseStatus,
  LpHome,
  LpJourney,
  LpLedger,
  LpNextBadge,
  LpPath,
  LpQuiz,
  LpSubject,
  LpSubjectRow,
} from '../models/learnPath.types';

const ratio = (done: number, total: number) =>
  total > 0 ? Math.max(0, Math.min(1, done / total)) : 0;

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

const isLocked = (s: LpLockStateDto | undefined) => s?.status === 'locked';
const lockMessage = (s: LpLockStateDto | undefined) =>
  s?.message ?? s?.lockReason?.message ?? null;

function nextBadge(b: LpBadgeProgressDto): LpNextBadge {
  const current = b.current ?? 0;
  const unit = b.type === 'streak' ? 'streak days' : 'XP';
  return {
    name: b.name,
    color: b.color,
    current,
    threshold: b.threshold,
    progressLabel: `${current} of ${b.threshold} ${unit}`,
    progress: ratio(current, b.threshold),
  };
}

export function mapHome(d: LpDashboardDto): LpHome {
  const g = d.gamification;
  const cs = d.currentSubject;
  const rank = d.semesterRank;
  const offer = d.comebackOffer;
  const offerXp =
    offer && typeof offer.xpAmount === 'number'
      ? offer.xpAmount
      : typeof offer?.xp === 'number'
      ? offer.xp
      : null;
  return {
    level: {
      number: g.level.number,
      title: g.level.title,
      currentXp: g.level.currentXp,
      requiredXp: g.level.requiredXp,
      progress: ratio(g.level.currentXp, g.level.requiredXp),
    },
    totalXp: g.totalXp,
    weeklyXp: g.weeklyXp,
    streak: { current: g.streak.current, best: g.streak.best },
    next: d.nextExercise
      ? {
          id: d.nextExercise.id,
          title: d.nextExercise.title,
          minutes: d.nextExercise.estimatedMinutes,
          xp: d.nextExercise.baseXp,
        }
      : null,
    currentSubject: cs
      ? {
          id: cs.id,
          pathId: cs.pathId,
          name: cs.name,
          completed: cs.completed,
          total: cs.total,
          progress: ratio(cs.completed, cs.total),
          difficulties: cs.difficulties
            .filter(x => x.total > 0)
            .map(x => ({
              key: x.key,
              name: x.name,
              completed: x.completed,
              total: x.total,
            })),
        }
      : null,
    comingUp: (d.comingUpNext ?? []).map(c => ({
      name: c.name,
      lockMessage: c.lockMsg,
    })),
    badges: d.badges.earned.map(b => ({ name: b.name, color: b.color })),
    nextBadges: d.badges.next.map(nextBadge),
    rankLine:
      rank && rank.rank
        ? `You're #${rank.rank} of ${rank.totalStudents} this semester · top ${rank.topPercent}%`
        : null,
    comeback: offer
      ? {
          xp: offerXp,
          message: typeof offer.message === 'string' ? offer.message : null,
        }
      : null,
  };
}

export const mapPaths = (d: LpPathsDto): LpPath[] =>
  d.paths.map(p => ({
    id: p.id,
    name: p.name,
    description: p.description,
    completedSubjects: p.completedSubjects,
    subjectCount: p.subjectCount,
    percent: p.completionPercent,
    isAssigned: p.isAssigned,
    hasProgress: p.hasProgress,
  }));

/** The current skill first (web: Today's skills), the rest in server order. */
export const currentFirst = <T extends { id: number }>(
  paths: T[],
  currentId: number | null | undefined,
): T[] => [
  ...paths.filter(p => p.id === currentId),
  ...paths.filter(p => p.id !== currentId),
];

export const pathDone = (p: {
  completedSubjects: number;
  subjectCount: number;
}) => p.subjectCount > 0 && p.completedSubjects >= p.subjectCount;

/** "In progress · 1 of 3 levels done" (same words as the web). */
export function pathStatus(p: LpPath): string {
  if (!p.subjectCount) return 'No levels yet';
  if (pathDone(p)) return 'All levels done';
  const levels = plural(p.subjectCount, 'level');
  return p.hasProgress
    ? `In progress · ${p.completedSubjects} of ${levels} done`
    : `Not started · ${levels}`;
}

const subjectRow = (
  s: LpSubjectSummaryDto,
  no: number,
  extra: boolean,
): LpSubjectRow => ({
  id: s.id,
  no: s.no ?? no,
  extra,
  name: s.name,
  description: s.description,
  completed: s.completedCount,
  total: s.totalCount,
  percent: s.completionPercent,
  locked: isLocked(s.lockState),
  lockMessage: isLocked(s.lockState) ? lockMessage(s.lockState) : null,
});

export const mapJourney = (d: LpJourneyDto): LpJourney => ({
  path: d.path
    ? {
        id: d.path.id,
        name: d.path.name,
        description: d.path.description,
        semester: d.path.semester?.name ?? null,
      }
    : null,
  subjects: [
    ...(d.mainFlow ?? []).map((s, i) => subjectRow(s, i + 1, false)),
    ...(d.branches ?? []).map((s, i) =>
      subjectRow(s, (d.mainFlow?.length ?? 0) + i + 1, true),
    ),
  ],
});

export const levelDone = (l: LpSubjectRow) =>
  l.total > 0 && l.completed >= l.total;

/** "You are here": the first open level with something left to do. */
export const currentLevel = (levels: LpSubjectRow[]) =>
  levels.find(l => !l.locked && !levelDone(l) && l.total > 0);

/** The exercise to do next in a level; a skipped one only when nothing else is left. */
export function nextExercise(s: LpSubject): LpExerciseRow | undefined {
  const open = s.levels
    .filter(l => !l.locked)
    .flatMap(l => l.exercises)
    .filter(e => e.status === 'todo' || e.status === 'skipped');
  return open.find(e => e.status !== 'skipped') ?? open[0];
}

function exerciseStatus(e: LpExerciseSummaryDto): LpExerciseStatus {
  if (e.status === 'completed') return 'done';
  if (e.status === 'skipped') return 'skipped';
  if (isLocked(e.lockState) || e.submissionState === 'locked') return 'locked';
  return 'todo';
}

const exerciseRow = (e: LpExerciseSummaryDto): LpExerciseRow => ({
  id: e.id,
  title: e.title,
  kind: e.kind || e.exerciseType,
  minutes: e.estimatedMinutes,
  baseXp: e.baseXp,
  earnedXp: e.earnedXp,
  status: exerciseStatus(e),
});

export const mapSubject = (d: LpSubjectDto): LpSubject => ({
  id: d.subject.id,
  name: d.subject.name,
  pathId: d.pathId,
  openAll: !!d.openAll,
  levels: d.difficultyLevels.map(l => ({
    key: l.key,
    name: l.name,
    completed: l.completedCount,
    total: l.totalCount,
    progress: ratio(l.completedCount, l.totalCount),
    locked: isLocked(l.lockState),
    lockMessage: isLocked(l.lockState) ? lockMessage(l.lockState) : null,
    exercises: l.exercises.map(exerciseRow),
  })),
});

// ── contentHtml → plain blocks ───────────────────────────────────────────────

const attr = (tag: string, name: string): string | null => {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(
    tag,
  );
  return m ? decodeHtmlEntities(m[2] ?? m[3] ?? '') : null;
};

const stripTags = (html: string) =>
  decodeHtmlEntities(html.replace(/<[^>]+>/g, ''))
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();

const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

/** "https://www.youtube.com/embed/ID?…" → "https://www.youtube.com/watch?v=ID" */
export function youtubeWatchUrl(src: string): string | null {
  const m =
    /youtube(?:-nocookie)?\.com\/(?:embed|shorts)\/([\w-]{6,})/i.exec(src) ??
    /youtu\.be\/([\w-]{6,})/i.exec(src) ??
    /youtube\.com\/watch\?(?:.*&)?v=([\w-]{6,})/i.exec(src);
  return m ? `https://www.youtube.com/watch?v=${m[1]}` : null;
}

function videoBlock(src: string, title: string | null): LpContentBlock | null {
  const url = src.startsWith('//') ? `https:${src}` : src;
  if (!isWebUrl(url)) return null;
  return {
    type: 'video',
    title: title || 'Video',
    url: youtubeWatchUrl(url) ?? url,
  };
}

/**
 * The exercise's HTML as paragraphs, link buttons and videos, without a
 * WebView: tags are dropped, entities decoded, <a href> become buttons and a
 * YouTube <iframe> becomes a "Watch video" button.
 */
export function htmlToBlocks(
  html: string | null | undefined,
): LpContentBlock[] {
  if (!html) return [];
  const blocks: LpContentBlock[] = [];
  const chunks = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .split(/<br\s*\/?>|<\/(?:p|div|li|h[1-6]|blockquote|pre|tr)>/i);
  for (const chunk of chunks) {
    const media: LpContentBlock[] = [];
    let body = chunk.replace(
      /<iframe\b([^>]*)>(?:[\s\S]*?<\/iframe>)?/gi,
      (tag: string) => {
        const src = attr(tag, 'src');
        const v = src ? videoBlock(src, attr(tag, 'title')) : null;
        if (v) media.push(v);
        return '';
      },
    );
    body = body.replace(
      /<a\b([^>]*)>([\s\S]*?)<\/a>/gi,
      (_: string, attrs: string, inner: string) => {
        const href = attr(` ${attrs}`, 'href');
        const label = stripTags(inner);
        if (href && isWebUrl(href))
          media.push({ type: 'link', label: label || 'Open link', url: href });
        return inner;
      },
    );
    const text = stripTags(body);
    const onlyLinks =
      media.length > 0 &&
      media.every(b => b.type === 'link') &&
      text === media.map(b => (b.type === 'link' ? b.label : '')).join(' ');
    if (text && !onlyLinks) blocks.push({ type: 'text', text });
    blocks.push(...media);
  }
  return blocks;
}

export function mapExercise(d: LpExerciseDto): LpExercise {
  let content = htmlToBlocks(d.contentHtml);
  if (d.videoEmbed && !content.some(b => b.type === 'video')) {
    const v = videoBlock(d.videoEmbed, d.title);
    if (v) content = [v, ...content];
  }
  // the PDF gets its own "Open document" button
  if (d.pdfUrl)
    content = content.filter(b => !(b.type === 'link' && b.url === d.pdfUrl));
  return {
    id: d.id,
    title: d.title,
    kind: d.kind || d.type,
    pathId: d.pathId,
    subjectId: d.subject.id,
    subjectName: d.subject.name,
    levelName: d.level.name,
    minutes: d.estimatedMinutes,
    baseXp: d.baseXp,
    earnedXp: d.earnedXp,
    completed: d.completed || d.status === 'completed',
    pdfUrl: d.pdfUrl,
    labId: d.labId,
    quizId: d.quizId,
    content,
  };
}

/** Tries left; null = until passed. Without a pass mark a quiz has one try. */
function triesLeft(d: LpQuizDto): number | null {
  if (!d.passPercent) return d.submission ? 0 : 1;
  if (!d.maxAttempts) return null;
  return Math.max(0, d.maxAttempts - (d.attempts ?? 0));
}

export const mapQuiz = (d: LpQuizDto): LpQuiz => ({
  title: d.quiz.title,
  description: d.quiz.description,
  showAnswers: d.showAnswers,
  questions: d.questions.map(q => ({
    id: q.id,
    text: decodeHtmlEntities(q.question),
    options: q.options.map(o => decodeHtmlEntities(o)),
    multiple: q.multiple,
    selected: q.selected ?? [],
    correct: q.correct ?? [],
    isCorrect: typeof q.isCorrect === 'boolean' ? q.isCorrect : null,
  })),
  result: d.submission
    ? {
        correct: d.submission.correct,
        total: d.submission.total,
        percent: d.submission.percent,
        xp: d.submission.xp,
      }
    : null,
  passPercent: d.passPercent ?? 0,
  passed: d.passed ?? null,
  canRetry: !!d.submission && d.canSubmit === true,
  triesLeft: triesLeft(d),
});

/** "2026-12-14 11:35:38" (India time) → "14 Dec · 11:35 AM" */
export function ledgerDate(value: string): string {
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(value)
    ? `${value.replace(' ', 'T')}+05:30`
    : value;
  const d = toIst(iso);
  return d.isValid() ? d.format('D MMM · h:mm A') : value;
}

export const mapLedger = (d: LpLedgerDto): LpLedger => ({
  total: d.total,
  entries: d.entries.map((e, i) => ({
    key: `${i}-${e.date}`,
    amount: e.amount,
    label: e.label,
    detail: e.detail,
    date: ledgerDate(e.date),
  })),
});

function boardSummary(c: LpLeaderboardDto['currentLearner']): string {
  if (!c.hasXp || !c.rank) return 'Earn XP to get ranked';
  const base = c.batchRankLabel || `#${c.rank} of ${c.totalStudents}`;
  if (c.isFirst)
    return c.leadOverNext > 0
      ? `${base} · ${c.leadOverNext} XP ahead of #2`
      : `${base} · you're on top`;
  if (c.nextRank && c.xpToNextRank > 0)
    return `${base} · ${c.xpToNextRank} XP to #${c.nextRank}`;
  return base;
}

export function mapBoard(d: LpLeaderboardDto): LpBoard {
  const p = d.period;
  return {
    title: p.type === 'weekly' ? p.name : `Semester · ${p.name}`,
    rangeLabel: p.rangeLabel ?? null,
    weekOffset: p.weekOffset ?? 0,
    canGoBack: !!p.canGoBack,
    canGoForward: !!p.canGoForward,
    summary: boardSummary(d.currentLearner),
    rows: d.entries.map(e => ({
      rank: e.rank,
      name: e.displayName,
      className: e.className,
      score: e.score,
      isMe: e.isCurrentUser,
    })),
    unranked: (d.unranked ?? []).map(u => u.displayName),
  };
}

/** "~30 min · +20 XP" */
export function exerciseMeta(minutes: number, xp: number): string {
  return [minutes ? `~${minutes} min` : null, xp ? `+${xp} XP` : null]
    .filter(Boolean)
    .join(' · ');
}
