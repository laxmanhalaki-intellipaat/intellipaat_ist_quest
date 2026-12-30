import dayjs from 'dayjs';
import type {
  PassportAchievementDetailDto,
  PassportCategoryDto,
  PassportClaimBodyDto,
  PassportEvidenceDto,
  PassportEvidenceFileDto,
  PassportMeDto,
  PassportPortfolioDto,
  PassportProfileBodyDto,
  PassportProfileDto,
  PassportSelfSkillDto,
  PassportSkillsDto,
} from '@services/api/quest';
import { toIst } from '@services/api/quest';
import type {
  AchievementCategory,
  AchievementDetail,
  AchievementForm,
  AchievementStatus,
  Evidence,
  Fact,
  PassportEditState,
  PassportLink,
  PassportProfile,
  PassportProfileForm,
  PassportSkillChips,
} from '../models/progress.types';

/**
 * ist-core /passport/me/{profile,skills,achievements/{id}} → the Passport and
 * Achievement screens. Wording follows the web app's Passport.
 */

const nonEmpty = (s: string | null | undefined): string | null =>
  s && s.trim() ? s.trim() : null;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (parts[0][0] + last).toUpperCase();
}

/** "2026-12-02" (a calendar date, no time zone) → "2 Dec 2026". */
const day = (date: string, fmt = 'D MMM YYYY') =>
  dayjs(date.slice(0, 10)).format(fmt);
/** A timestamp in India time → "2 Dec 2026". */
const istDay = (iso: string | null) =>
  iso ? toIst(iso).format('D MMM YYYY') : null;

// ── Profile ────────────────────────────────────────────────────────────────

const LINKS: { key: 'github' | 'linkedin' | 'website'; label: string }[] = [
  { key: 'github', label: 'GitHub' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'website', label: 'Website' },
];

function portfolioLinks(d: PassportProfileDto['links']): PassportLink[] {
  const list = (d.portfolio ?? []) as (
    | { title?: string; url: string }
    | string
  )[];
  return list
    .map(p => (typeof p === 'string' ? { url: p } : p))
    .filter(p => nonEmpty(p.url))
    .map((p, i) => ({
      key: `portfolio-${i}`,
      label: nonEmpty((p as { title?: string }).title) ?? 'Portfolio',
      url: p.url.trim(),
    }));
}

export function toPassportProfile(d: PassportProfileDto): PassportProfile {
  const o = d.official;
  const official: Fact[] = [
    { label: 'Roll number', value: o.roll_number ?? '' },
    { label: 'College', value: o.college?.name ?? '' },
    { label: 'Batch', value: o.batch ?? '' },
    { label: 'Semester', value: o.semester?.name ?? '' },
    { label: 'Class', value: o.class?.name ?? '' },
    {
      label: o.programs.length > 1 ? 'Programs' : 'Program',
      value: o.programs.map(p => p.label).join(', '),
    },
  ].filter(f => f.value);
  const links = d.links ?? {
    github: '',
    linkedin: '',
    website: '',
    portfolio: [],
  };
  return {
    name: o.name,
    initials: initials(o.name),
    photoUrl: nonEmpty(d.photo_url),
    headline: nonEmpty(d.headline),
    bio: nonEmpty(d.bio),
    official,
    links: [
      ...LINKS.filter(l => nonEmpty(links[l.key])).map(l => ({
        ...l,
        url: links[l.key].trim(),
      })),
      ...portfolioLinks(links),
    ],
    interests: (d.interests ?? []).filter(i => nonEmpty(i)),
    completeness: Math.max(0, Math.min(100, Math.round(d.completeness ?? 0))),
  };
}

// ── Skills ─────────────────────────────────────────────────────────────────

export function toPassportSkillChips(d: PassportSkillsDto): PassportSkillChips {
  return {
    verified: d.verified.map(s => ({
      id: s.skill_key,
      name: s.name,
      level: `level ${s.level}`,
      achievementId:
        s.evidence_achievement_id != null
          ? String(s.evidence_achievement_id)
          : null,
    })),
    selfReported: d.self_reported.map(s => ({
      id: s.skill_key,
      name: s.name,
      level: nonEmpty(s.level_label) ?? (s.level > 0 ? `level ${s.level}` : ''),
      achievementId: null,
    })),
  };
}

/** When /passport/me/skills fails: the verified skills of /passport/me. */
export function skillChipsFromMe(d: PassportMeDto): PassportSkillChips {
  return {
    verified: d.skills.verified.map(s => ({
      id: s.skill_key,
      name: s.name,
      level: `level ${s.level}`,
      achievementId: null,
    })),
    selfReported: [],
  };
}

// ── Achievement detail ─────────────────────────────────────────────────────

const STATUS: Record<AchievementStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  in_review: 'In review',
  changes_requested: 'Changes requested',
  verified: 'Verified',
  rejected: 'Rejected',
  revoked: 'Revoked',
  withdrawn: 'Withdrawn',
};

/** The server's status → the app's ("under_review" is our "in_review"). */
const toStatus = (s: string): AchievementStatus =>
  s === 'under_review'
    ? 'in_review'
    : s in STATUS
    ? (s as AchievementStatus)
    : 'submitted';

/** outcome_type → label (web: the claim form's Outcome list) */
export const OUTCOME: Record<string, string> = {
  participation: 'Took part',
  qualification: 'Qualified',
  selection: 'Selected',
  finalist: 'Finalist',
  winner: 'Winner',
  rank: 'Ranked',
  award: 'Award',
  completion: 'Completed',
  publication: 'Published',
  other: 'Other',
};

const CHANGE_SOURCE: Record<string, string> = {
  owner_system: 'Added automatically',
  system: 'Added automatically',
  student: 'You',
  owner: 'You',
  reviewer: 'IST reviewer',
  staff: 'IST staff',
  admin: 'IST staff',
  admin_correction: 'IST staff',
};

const DECISION: Record<string, string> = {
  approve: 'Approved',
  approved: 'Approved',
  verify: 'Verified',
  verified: 'Verified',
  reject: 'Rejected',
  rejected: 'Rejected',
  request_changes: 'Changes requested',
  changes_requested: 'Changes requested',
  revoke: 'Revoked',
  revoked: 'Revoked',
};

/** "changes_requested" → "Changes requested" */
export function humanize(key: string): string {
  const s = key.replace(/[_-]+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}

function dateRange(start: string | null, end: string | null): string | null {
  if (start && end) {
    const sameYear = start.slice(0, 4) === end.slice(0, 4);
    return start === end
      ? day(end)
      : `${day(start, sameYear ? 'D MMM' : 'D MMM YYYY')} – ${day(end)}`;
  }
  if (start) return `From ${day(start)}`;
  if (end) return day(end);
  return null;
}

function sizeLabel(bytes: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const SKIP_DETAIL = /(^|_)(id|key)$/;

/** Key facts from `details`: skill levels get their own wording. */
function toFacts(code: string, details: Record<string, unknown>): Fact[] {
  const str = (v: unknown) =>
    typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
  if (code === 'skill_level') {
    const level = str(details.level);
    const label = str(details.level_label);
    return [
      { label: 'Skill', value: str(details.skill_name) },
      {
        label: 'Level',
        value: [level, label].filter(Boolean).join(' · '),
      },
      { label: 'Framework', value: str(details.framework_version) },
    ].filter(f => f.value);
  }
  return Object.entries(details ?? {})
    .filter(([k]) => !SKIP_DETAIL.test(k))
    .map(([k, v]) => ({ label: humanize(k), value: str(v) }))
    .filter(f => f.value);
}

function toEvidence(e: PassportEvidenceDto, source: string): Evidence | null {
  if (e.kind === 'source_event')
    return {
      id: String(e.id),
      kind: 'record',
      label: `Recorded by ${source}`,
      url: null,
      mime: null,
      size: null,
    };
  if (e.kind === 'file')
    return {
      id: String(e.id),
      kind: 'file',
      label: nonEmpty(e.label) ?? nonEmpty(e.file_name) ?? 'File',
      url: null,
      mime: e.mime,
      size: [nonEmpty(e.file_name), sizeLabel(e.size_bytes)]
        .filter(Boolean)
        .join(' · '),
    };
  // the server's kind is "url"
  if ((e.kind === 'url' || e.kind === 'link') && nonEmpty(e.url))
    return {
      id: String(e.id),
      kind: 'link',
      label: nonEmpty(e.label) ?? e.url!.replace(/^https?:\/\//, ''),
      url: e.url!.trim(),
      mime: e.mime,
      size: null,
    };
  return null;
}

export function toAchievementDetail(
  d: PassportAchievementDetailDto,
): AchievementDetail {
  const status = toStatus(d.status);
  const source = nonEmpty(d.source_label) ?? humanize(d.source_system);
  return {
    id: String(d.id),
    title: d.title,
    category: d.category?.name ?? 'Achievement',
    status,
    statusLabel: STATUS[status],
    source,
    issuer: nonEmpty(d.issuer),
    dates: dateRange(d.start_date, d.end_date),
    verifiedOn: status === 'verified' ? istDay(d.verified_at) : null,
    submittedOn: istDay(d.submitted_at),
    description: nonEmpty(d.description),
    contribution: nonEmpty(d.contribution),
    role: nonEmpty(d.student_role),
    outcome: d.outcome_type
      ? OUTCOME[d.outcome_type] ?? humanize(d.outcome_type)
      : null,
    facts: toFacts(d.category?.code ?? '', d.details ?? {}),
    evidence: (d.evidence ?? [])
      .map(e => toEvidence(e, source))
      .filter((e): e is Evidence => e !== null),
    // a pending review has no decision yet: nothing to show
    reviews: (d.reviews ?? [])
      .filter(r => r.decision !== 'pending')
      .map((r, i) => ({
        id: String(r.id ?? i),
        decision: r.decision
          ? DECISION[r.decision] ?? humanize(r.decision)
          : 'Reviewed',
        note: nonEmpty(r.reason),
        date: istDay(r.decided_at ?? null),
      })),
    history: [...(d.history ?? [])]
      .sort((a, b) => b.revision - a.revision)
      .map(h => ({
        revision: h.revision,
        source: CHANGE_SOURCE[h.change_source] ?? humanize(h.change_source),
        date: toIst(h.created_at).format('D MMM YYYY'),
      })),
    canEdit: !!d.can_edit,
    canSubmit: !!d.can_submit,
    canRequestCorrection: !!d.can_request_correction,
    version: d.version,
    form: {
      category: d.category?.code ?? '',
      title: d.title,
      issuer: d.issuer ?? '',
      startDate: d.start_date?.slice(0, 10) ?? '',
      endDate: d.end_date?.slice(0, 10) ?? '',
      role: d.student_role ?? '',
      outcome: d.outcome_type ?? '',
      description: d.description ?? '',
      contribution: d.contribution ?? '',
      link: '',
    },
  };
}

/** An evidence file → a data: URI the in-app viewer can show (PDF or image). */
export const evidenceDataUri = (f: PassportEvidenceFileDto): string =>
  `data:${f.mime || 'application/octet-stream'};base64,${f.data_base64}`;

// ── Editing ────────────────────────────────────────────────────────────────

/**
 * Categories the app can add in: the ones students may add by hand whose
 * form has no extra section (startup, open source and award details are
 * longer forms, still on the web).
 */
export const toAchievementCategories = (
  items: PassportCategoryDto[],
): AchievementCategory[] =>
  items
    .filter(c => c.manual_allowed && c.section === 'general')
    .map(c => ({ code: c.code, name: c.name }));

export const EMPTY_ACHIEVEMENT: AchievementForm = {
  category: '',
  title: '',
  issuer: '',
  startDate: '',
  endDate: '',
  role: '',
  outcome: '',
  description: '',
  contribution: '',
  link: '',
};

/** The form → POST /passport/me/achievements (new) or PATCH (with expected_version). */
export function toClaimBody(
  f: AchievementForm,
  edit?: { version: number },
): PassportClaimBodyDto {
  const link = f.link.trim();
  return {
    ...(edit ? { expected_version: edit.version } : { category: f.category }),
    title: f.title.trim(),
    issuer: f.issuer.trim(),
    start_date: f.startDate.trim() || null,
    end_date: f.endDate.trim() || null,
    student_role: f.role.trim(),
    description: f.description.trim(),
    contribution: f.contribution.trim(),
    outcome_type: f.outcome,
    ...(!edit && link ? { links: [link] } : {}),
  };
}

const commaList = (s: string) =>
  s
    .split(',')
    .map(x => x.trim())
    .filter(Boolean);

/** Profile, skills and portfolio → the values the edit forms start from. */
export function toPassportEditState(
  profile: PassportProfileDto | null,
  skills: PassportSkillsDto | null,
  portfolio: PassportPortfolioDto | null,
): PassportEditState {
  const self = (skills?.self_reported ?? []).map(s => ({
    name: s.name,
    levelLabel: s.level_label ?? '',
  }));
  const links = profile?.links;
  return {
    profile: profile
      ? {
          headline: profile.headline ?? '',
          bio: profile.bio ?? '',
          github: links?.github ?? '',
          linkedin: links?.linkedin ?? '',
          website: links?.website ?? '',
          interests: (profile.interests ?? []).join(', '),
          skills: self.map(s => s.name).join(', '),
          version: profile.version,
          portfolio: ((links?.portfolio ?? []) as ({ url: string } | string)[])
            .map(p => (typeof p === 'string' ? p : p.url))
            .filter(Boolean),
        }
      : null,
    selfSkills: self,
    portfolio: portfolio
      ? {
          publicEnabled: portfolio.public_enabled,
          slug: portfolio.slug ?? '',
          sections: portfolio.sections ?? [],
          version: portfolio.version,
        }
      : null,
  };
}

/** The profile form → PATCH /passport/me/profile (portfolio links kept as they are). */
export function toProfileBody(
  f: PassportProfileForm,
  version: number,
  portfolio: string[],
): PassportProfileBodyDto {
  return {
    headline: f.headline.trim(),
    bio: f.bio.trim(),
    interests: commaList(f.interests),
    links: {
      github: f.github.trim(),
      linkedin: f.linkedin.trim(),
      website: f.website.trim(),
      portfolio,
    },
    expected_version: version,
  };
}

/** "Python, Git" → PUT /passport/me/skills, keeping the level labels of skills kept. */
export function toSkillsBody(
  text: string,
  current: { name: string; levelLabel: string }[],
): PassportSelfSkillDto[] {
  return commaList(text)
    .filter(
      (n, i, all) =>
        all.findIndex(m => m.toLowerCase() === n.toLowerCase()) === i,
    )
    .map(name => ({
      name,
      level_label:
        current.find(c => c.name.toLowerCase() === name.toLowerCase())
          ?.levelLabel ?? '',
    }));
}

/** true when the skills text names a different list than the current one */
export const skillsChanged = (
  text: string,
  current: { name: string }[],
): boolean =>
  commaList(text).join('\u0000').toLowerCase() !==
  current
    .map(c => c.name)
    .join('\u0000')
    .toLowerCase();
