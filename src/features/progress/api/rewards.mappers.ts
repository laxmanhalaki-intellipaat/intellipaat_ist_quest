import type {
  PassportAchievementDto,
  QuestAppealDto,
  PassportMeDto,
  PassportPortfolioDto,
  PassportProfileDto,
  PassportSkillsDto,
  RewardBadgesDto,
  RewardBoardDto,
  RewardBoardRowDto,
  RewardCatalogueBadgeDto,
  RewardGrantDto,
  RewardLeaderboardDto,
  RewardMeDto,
  RewardPrivacyDto,
  RewardTxDto,
} from '@services/api/quest';
import { toIst } from '@services/api/quest';
import type {
  Appeal,
  AppealStatus,
  Badge,
  BadgeIcon,
  BadgeTone,
  BoardInfo,
  BoardPrivacy,
  Leaderboard,
  LeaderboardRow,
  Passport,
  PassportRow,
  Reward,
  RewardStatus,
  SkillLevel,
  XpEntry,
  XpHistory,
  XpKind,
} from '../models/progress.types';
import {
  skillChipsFromMe,
  toPassportEditState,
  toPassportProfile,
  toPassportSkillChips,
} from './passport.mappers';

/**
 * ist-core rewards and passport → the Progress screens. Wording follows the
 * web app (Progress → XP & badges, Leaderboards, Prizes, Passport).
 */

const KIND_LABEL: Record<XpKind, string> = {
  award: 'Award',
  manual: 'Manual award',
  reversal: 'Reversal',
  adjustment: 'Correction',
};

const asKind = (k: string): XpKind =>
  k in KIND_LABEL ? (k as XpKind) : 'award';

/** Same wording as the web's "For" column. */
function xpTitle(t: RewardTxDto): string {
  if (t.rule)
    return t.rule.version_no
      ? `${t.rule.label} (v${t.rule.version_no})`
      : t.rule.label;
  if (t.kind === 'manual') return 'Awarded by staff';
  if (t.kind === 'adjustment') return 'Correction';
  if (t.kind === 'reversal' && t.reversal_of)
    return `Reversal of transaction #${t.reversal_of}`;
  return t.source_module;
}

export function toXpEntry(t: RewardTxDto): XpEntry {
  const kind = asKind(t.kind);
  const details = [
    t.note && t.note !== t.rule?.label ? t.note : null,
    t.cap_decision === 'partial'
      ? `Capped: ${t.amount} of ${t.requested_amount} XP.`
      : null,
  ].filter(Boolean);
  return {
    id: String(t.id),
    date: toIst(t.occurred_at).format('D MMM YYYY, h:mm a'),
    title: xpTitle(t),
    detail: details.length ? details.join(' ') : undefined,
    kind,
    kindLabel: KIND_LABEL[kind],
    reversed: t.reversed_by != null,
    amount: t.amount,
  };
}

const MODULE: Record<string, string> = {
  buildearn: 'Build & Earn',
  run: 'RUN',
  startup: 'Startup Studio',
  hardware: 'Hardware Innovation',
  creator: 'Creator Studio',
  quest: 'Quest',
};
const STATUSES: RewardStatus[] = [
  'recommended',
  'approved',
  'fulfilled',
  'paid',
  'rejected',
  'cancelled',
];

export function toReward(g: RewardGrantDto): Reward {
  const share =
    g.my_share == null
      ? null
      : `${g.currency ?? 'INR'} ${g.my_share.toLocaleString('en-IN', {
          maximumFractionDigits: 2,
        })}`;
  return {
    id: String(g.id),
    title: g.title,
    prize: [MODULE[g.source_module] ?? g.source_module, g.reward_type, share]
      .filter(Boolean)
      .join(' · '),
    status: (STATUSES as string[]).includes(g.status)
      ? (g.status as RewardStatus)
      : 'recommended',
    icon: g.source_module === 'quest' ? 'trophy' : 'award',
  };
}

export function toXpHistory(
  me: RewardMeDto,
  tx: { items: RewardTxDto[]; total: number },
  grants: RewardGrantDto[],
): XpHistory {
  return {
    summary: {
      total: me.balance.total_xp,
      week: me.balance.this_week_xp,
      month: me.balance.this_month_xp,
      badges: me.badges_count,
    },
    note: me.note ?? null,
    rewards: grants.map(toReward),
    entries: tx.items.map(toXpEntry),
    totalEntries: tx.total,
  };
}

// ── Badges ──────────────────────────────────────────────────────────────────

/** Medal colour goes with the icon, as in the prototype (not with the server's tier). */
const ICON_TONE: Record<BadgeIcon, BadgeTone> = {
  code: 'secondary',
  star: 'primary',
  flame: 'primary',
  bug: 'danger',
  users: 'success',
  git: 'success',
  database: 'secondary',
  target: 'secondary',
  trophy: 'warning',
  layers: 'secondary',
  award: 'warning',
};

/** A medal icon from the badge's key (the server sends no icon yet). */
function badgeIcon(key: string): BadgeIcon {
  const k = key.toLowerCase();
  if (k.includes('streak')) return 'flame';
  if (k.includes('accepted') || k.includes('solution') || k.includes('code'))
    return 'code';
  if (k.includes('century') || k.includes('xp')) return 'star';
  if (k.includes('mentor') || k.includes('team') || k.includes('peer'))
    return 'users';
  if (k.includes('contest') || k.includes('podium') || k.includes('rank'))
    return 'trophy';
  if (k.includes('bug') || k.includes('debug')) return 'bug';
  if (k.includes('merge') || k.includes('open_source') || k.includes('pr_'))
    return 'git';
  if (k.includes('sql') || k.includes('data')) return 'database';
  if (k.includes('level')) return 'layers';
  return 'award';
}

export function toBadge(c: RewardCatalogueBadgeDto): Badge {
  const earned = c.earned_count > 0;
  const prog = c.progress;
  const icon = badgeIcon(c.badge_key);
  const pct =
    prog && prog.target > 0
      ? Math.min(100, Math.round((prog.current / prog.target) * 100))
      : 0;
  return {
    id: String(c.badge_id),
    name: c.title,
    icon,
    tone: ICON_TONE[icon],
    earned,
    // "0 of 1" says nothing the empty bar doesn't, so only real counts are shown
    description:
      !earned && prog && prog.target > 1
        ? `${c.description} ${prog.current} of ${prog.target}.`
        : c.description,
    progress: earned ? 100 : pct,
  };
}

/** Earned first (newest first), then the ones still to win. */
export function toBadges(d: RewardBadgesDto): Badge[] {
  const earned = d.catalogue
    .filter(c => c.earned_count > 0)
    .sort((a, b) =>
      (b.last_earned_at ?? '').localeCompare(a.last_earned_at ?? ''),
    );
  const locked = d.catalogue.filter(c => c.earned_count === 0);
  return [...earned, ...locked].map(toBadge);
}

// ── Leaderboards and privacy ────────────────────────────────────────────────

export const toBoardInfo = (b: RewardBoardDto): BoardInfo => ({
  id: String(b.id),
  title: b.title,
  description: b.description,
});

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

const toRow = (r: RewardBoardRowDto): LeaderboardRow => ({
  rank: r.rank,
  name: r.anonymous && !r.is_me ? 'Anonymous student' : r.name,
  initials: r.anonymous && !r.is_me ? '?' : initialsOf(r.name),
  xp: r.value,
  isMe: r.is_me,
  anonymous: r.anonymous,
});

const METRIC: Record<string, string> = {
  xp: 'XP',
  event_count: 'Count',
  badges: 'Badges',
};
const PERIOD: Record<string, string> = {
  week: 'this week',
  month: 'this month',
};

/** "Updated just now" / "Updated 12 minutes ago" / "Updated 3 hours ago" / "Updated 14 Dec". */
export function updatedAgo(iso: string | null, now = Date.now()): string {
  if (!iso) return '';
  const mins = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `Updated ${hours} hour${hours === 1 ? '' : 's'} ago`;
  return `Updated ${toIst(iso).format('D MMM')}`;
}

export function toLeaderboard(
  d: RewardLeaderboardDto,
  now = Date.now(),
): Leaderboard {
  const metric = METRIC[d.board.metric] ?? 'Value';
  const period = PERIOD[d.board.period];
  const rows = d.items.map(toRow);
  return {
    boardId: String(d.board.id),
    title: d.board.title,
    description: d.board.description,
    valueLabel: period ? `${metric} ${period}` : metric,
    final: d.status === 'final',
    rows,
    me: d.me && !rows.some(r => r.isMe) ? toRow(d.me) : null,
    updated: updatedAgo(d.last_updated, now),
  };
}

export function toPrivacy(p: RewardPrivacyDto): BoardPrivacy {
  const status = ['none', 'pending', 'approved', 'rejected'].includes(
    p.alias_status,
  )
    ? (p.alias_status as BoardPrivacy['aliasStatus'])
    : 'none';
  return {
    optOut: p.leaderboard_opt_out,
    alias: p.alias,
    aliasStatus: status,
    pendingAlias: p.pending_alias,
    rejectReason: p.alias_reject_reason,
  };
}

// ── Passport ────────────────────────────────────────────────────────────────

const PENDING = new Set([
  'submitted',
  'under_review',
  'in_review',
  'changes_requested',
]);
const OUTCOME: Record<string, string> = {
  finalist: 'finalist',
  winner: 'winner',
  selection: 'selected',
  completion: 'completed',
  participation: 'took part',
};

function achievementDate(a: PassportAchievementDto): string {
  if (a.status === 'draft') return 'Draft';
  if (PENDING.has(a.status)) return 'Pending';
  const iso = a.verified_at ?? a.end_date ?? a.start_date;
  return iso ? toIst(iso).format('D MMM') : '';
}

export function toAchievementRow(a: PassportAchievementDto): PassportRow {
  const detail = [
    a.issuer,
    a.student_role,
    a.status === 'draft'
      ? 'not sent to IST yet'
      : PENDING.has(a.status)
      ? 'waiting for IST to check'
      : 'verified',
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    id: `a${a.id}`,
    title: a.title,
    detail: detail || (OUTCOME[a.outcome_type ?? ''] ?? a.category?.name ?? ''),
    date: achievementDate(a),
    pending: PENDING.has(a.status) || a.status === 'draft',
    achievementId: String(a.id),
  };
}

/**
 * Achievements other than skill levels (those are in Skills): verified ones
 * newest first, then the ones waiting for IST.
 */
export function toAchievementRows(d: PassportMeDto): PassportRow[] {
  const all = [...d.recent, ...d.pending].filter(
    (a, i, list) =>
      a.category?.code !== 'skill_level' &&
      (a.status === 'verified' || PENDING.has(a.status)) &&
      list.findIndex(b => b.id === a.id) === i,
  );
  const verified = all
    .filter(a => a.status === 'verified')
    .sort((a, b) => (b.verified_at ?? '').localeCompare(a.verified_at ?? ''));
  return [...verified, ...all.filter(a => PENDING.has(a.status))].map(
    toAchievementRow,
  );
}

export function toPassportSkills(d: PassportMeDto): SkillLevel[] {
  return d.skills.verified.map(s => ({
    id: s.skill_key,
    name: s.name,
    fullName: s.name,
    level: s.level,
    levelLabel: s.level_label ?? undefined,
    verifiedOn: s.assessed_at ? toIst(s.assessed_at).format('D MMM') : null,
  }));
}

export function toPassport(
  d: PassportMeDto,
  contests: PassportRow[],
  publicUrl: string | null,
  extra: {
    profile?: PassportProfileDto | null;
    skills?: PassportSkillsDto | null;
    portfolio?: PassportPortfolioDto | null;
    /** my drafts (GET /passport/me/achievements?status=draft) */
    drafts?: PassportAchievementDto[];
  } = {},
): Passport {
  const o = d.profile?.official;
  const name = o?.name ?? '';
  const synced = d.last_synced_at ?? d.profile?.last_synced_at ?? null;
  return {
    name,
    initials: initialsOf(name),
    programme: [
      o?.programs.map(p => p.label).join(', '),
      o?.semester?.name,
      o?.class?.name,
      o?.college?.name,
    ]
      .filter(Boolean)
      .join(' · '),
    passportId: o?.roll_number ?? '',
    updated: synced ? toIst(synced).format('D MMM YYYY') : '',
    shareUrl: publicUrl,
    skills: toPassportSkills(d),
    contributions: [
      ...toAchievementRows(d),
      ...(extra.drafts ?? [])
        .filter(a => a.status === 'draft')
        .filter(a => ![...d.recent, ...d.pending].some(b => b.id === a.id))
        .map(toAchievementRow),
    ],
    contests,
    profile: extra.profile ? toPassportProfile(extra.profile) : null,
    skillChips: extra.skills
      ? toPassportSkillChips(extra.skills)
      : skillChipsFromMe(d),
    edit: toPassportEditState(
      extra.profile ?? null,
      extra.skills ?? null,
      extra.portfolio ?? null,
    ),
  };
}

// ── Appeals (GET /quest/appeals) ────────────────────────────────────────────

const APPEAL: Record<string, { status: AppealStatus; label: string }> = {
  open: { status: 'waiting', label: 'Waiting for a reply' },
  in_review: { status: 'review', label: 'Under review' },
  upheld: { status: 'accepted', label: 'Accepted' },
  accepted: { status: 'accepted', label: 'Accepted' },
  rejected: { status: 'rejected', label: 'Not accepted' },
  withdrawn: { status: 'withdrawn', label: 'Withdrawn' },
};

export function toAppeal(
  a: QuestAppealDto,
  about: { key: string; label: string }[],
): Appeal {
  const s = APPEAL[a.status] ?? APPEAL.open;
  const aboutLabel = about.find(o => o.key === a.about)?.label;
  const sent = `Sent ${toIst(a.created_at).format('D MMM')}`;
  return {
    id: String(a.id),
    title: aboutLabel ? `${a.subject} · ${aboutLabel}` : a.subject,
    sent: a.decided_at
      ? `${sent} · decided ${toIst(a.decided_at).format('D MMM')}`
      : sent,
    status: s.status,
    statusLabel: s.label,
    decisionNote: a.decision_note,
  };
}
