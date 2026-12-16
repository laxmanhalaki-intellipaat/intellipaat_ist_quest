import dayjs from 'dayjs';
import type {
  PassportAchievementDetailDto,
  PassportEvidenceDto,
  PassportEvidenceFileDto,
  PassportMeDto,
  PassportProfileDto,
  PassportSkillsDto,
} from '@services/api/quest';
import { toIst } from '@services/api/quest';
import type {
  AchievementDetail,
  AchievementStatus,
  Evidence,
  Fact,
  PassportLink,
  PassportProfile,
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
  const list = (d.portfolio ?? []) as ({ title?: string; url: string } | string)[];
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
};

const OUTCOME: Record<string, string> = {
  completion: 'Completed',
  finalist: 'Finalist',
  winner: 'Winner',
  selection: 'Selected',
  participation: 'Took part',
};

const CHANGE_SOURCE: Record<string, string> = {
  owner_system: 'Added automatically',
  system: 'Added automatically',
  student: 'You',
  owner: 'You',
  reviewer: 'IST reviewer',
  staff: 'IST staff',
  admin: 'IST staff',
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
  if (e.kind === 'link' && nonEmpty(e.url))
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
  const status = (d.status in STATUS ? d.status : 'submitted') as AchievementStatus;
  const source = nonEmpty(d.source_label) ?? humanize(d.source_system);
  return {
    id: String(d.id),
    title: d.title,
    category: d.category.name,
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
    facts: toFacts(d.category.code, d.details ?? {}),
    evidence: (d.evidence ?? [])
      .map(e => toEvidence(e, source))
      .filter((e): e is Evidence => e !== null),
    reviews: (d.reviews ?? []).map((r, i) => ({
      id: String((r as { id?: unknown }).id ?? i),
      decision: r.decision
        ? DECISION[r.decision] ?? humanize(r.decision)
        : 'Reviewed',
      note: nonEmpty(r.note ?? null),
      date: istDay(r.created_at ?? null),
    })),
    history: [...(d.history ?? [])]
      .sort((a, b) => b.revision - a.revision)
      .map(h => ({
        revision: h.revision,
        source: CHANGE_SOURCE[h.change_source] ?? humanize(h.change_source),
        date: toIst(h.created_at).format('D MMM YYYY'),
      })),
    canChangeOnWeb: !!(d.can_edit || d.can_request_correction),
  };
}

/** An evidence file → a data: URI the in-app viewer can show (PDF or image). */
export const evidenceDataUri = (f: PassportEvidenceFileDto): string =>
  `data:${f.mime || 'application/octet-stream'};base64,${f.data_base64}`;
