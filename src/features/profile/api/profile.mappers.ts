import dayjs, { type Dayjs } from 'dayjs';
import type { CoreMeDto } from '@services/api/quest';
import { formatCurrency } from '@utils/number';
import { initials } from '@utils/string';
import type { AccountSummary } from '../models/account.types';
import type { IstUserStatus, StudentProfile } from '../models/profile.types';
import type {
  AccountDto,
  CheckIstUserDto,
  ProfileDto,
  ProfileExtrasDto,
} from './profile.dto';

/** "today", "5 days ago", "3 months ago", "2 years ago" */
export function timeAgo(iso: string, now: Dayjs = dayjs()): string {
  const d = dayjs(iso);
  const days = now.startOf('day').diff(d.startOf('day'), 'day');
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  const months = now.diff(d, 'month');
  if (months < 12)
    return `${Math.max(1, months)} month${months > 1 ? 's' : ''} ago`;
  const years = now.diff(d, 'year');
  return `${years} year${years > 1 ? 's' : ''} ago`;
}

/** Account = student identity (getProfile) + fees / tickets (mock, no IST API yet). */
export function toAccount(
  dto: AccountDto,
  student: StudentProfile,
  now: Dayjs = dayjs(),
): AccountSummary {
  return {
    student: accountStudent(student),
    feeDue: dto.fee_due
      ? {
          amountLabel: formatCurrency(dto.fee_due.amount, dto.fee_due.currency),
          dueLabel: dayjs(dto.fee_due.due_date).format('D MMM'),
        }
      : null,
    duesCount: dto.dues_count ?? 0,
    passwordLabel: dto.password_changed_at
      ? `Last changed ${timeAgo(dto.password_changed_at, now)}`
      : 'Keep your account secure',
    openTickets: dto.open_tickets ?? 0,
  };
}

const GENDERS: Record<string, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
  undisclosed: 'Prefer not to say',
};

/** +919876543210 / 9876543210 → "+91 98765 43210"; other formats are shown as sent. */
export function formatPhone(phone: string): string {
  const m = /^(?:\+91)?([6-9]\d{4})(\d{5})$/.exec(phone.replace(/\s/g, ''));
  return m ? `+91 ${m[1]} ${m[2]}` : phone;
}

const dash = (v?: string | null) => (v && v.trim() ? v : '—');

/** "2022-26" / "2022-2026" → "2022 to 2026"; anything else as sent. */
export function formatBatch(batch?: string | null): string {
  if (!batch?.trim()) return '—';
  const m = /^(\d{4})\s*[-–]\s*(\d{2}|\d{4})$/.exec(batch.trim());
  if (!m) return batch;
  const end = m[2].length === 2 ? `${m[1].slice(0, 2)}${m[2]}` : m[2];
  return `${m[1]} to ${end}`;
}

/**
 * getProfile has no DOB / gender / phone / address / mentor yet: they show "—"
 * (and "Not assigned yet" for the mentor) until the API sends them.
 */
export function toProfile(dto: ProfileDto & ProfileExtrasDto): StudentProfile {
  const extra = dto;
  const relation = (r: string) =>
    r.trim()
      ? r.trim()[0].toUpperCase() + r.trim().slice(1).toLowerCase()
      : 'Guardian';
  const [first = '', ...rest] = dto.name.trim().split(/\s+/);
  return {
    fullName: dto.name,
    firstName: dto.first_name?.trim() || first,
    lastName: dto.first_name?.trim()
      ? dto.last_name?.trim() ?? ''
      : rest.join(' '),
    initials: initials(dto.name),
    avatarUrl: dto.avatar_url || null,
    program: dto.classes?.[0]?.name ?? dto.college?.name ?? '—',
    section: dash(dto.section),
    semesterLabel: dash(dto.current_semester?.name),
    rollNo: dash(dto.roll_number),
    personal: {
      dateOfBirth: extra.date_of_birth
        ? dayjs(extra.date_of_birth).format('D MMMM YYYY')
        : '—',
      gender: extra.gender ? GENDERS[extra.gender] ?? extra.gender : '—',
      email: dash(dto.email),
      phone: extra.phone ? formatPhone(extra.phone) : '—',
      address: dash(extra.address),
    },
    phoneRaw: extra.phone?.trim() ?? '',
    academic: {
      batch: formatBatch(dto.batch),
      campus: dto.college?.name ?? '—',
      mentor: extra.mentor_name || null,
    },
    bloodGroup: extra.blood_group?.trim() || null,
    guardians: (extra.guardians ?? []).map(g => ({
      name: g.name,
      initials: initials(g.name),
      relation: relation(g.relation),
      email: dash(g.email),
      phone: g.phone ? formatPhone(g.phone) : '—',
    })),
    emergency: extra.emergency_contact
      ? {
          name: extra.emergency_contact.name,
          relationship: relation(extra.emergency_contact.relationship),
          phone: formatPhone(extra.emergency_contact.phone),
        }
      : null,
    updatedLabel: extra.updated_at
      ? dayjs(extra.updated_at).format('D MMM YYYY')
      : null,
  };
}

export function toIstUserStatus(dto: CheckIstUserDto): IstUserStatus {
  return {
    isIst: dto.is_ist === true,
    hasLearningPath: !!dto.student?.has_learning_path,
  };
}

/**
 * GET /me (ist-core) → the profile. /me has the user and the student record
 * (roll no, college, batch, semester, class); DOB, gender, phone, address,
 * guardians and the emergency contact aren't in any IST API yet, so they
 * show "—" or their card is hidden. The mentor comes from /quest/mentor.
 */
export function toProfileFromMe(
  me: CoreMeDto,
  mentorName: string | null = null,
): StudentProfile {
  const u = me.user;
  const s = me.student;
  const fullName =
    u.display_name?.trim() ||
    [u.first_name, u.last_name].filter(Boolean).join(' ') ||
    u.email.split('@')[0];
  const [first = '', ...rest] = fullName.split(/\s+/);
  return {
    fullName,
    firstName: u.first_name?.trim() || first,
    lastName: u.first_name?.trim() ? u.last_name?.trim() ?? '' : rest.join(' '),
    initials: initials(fullName),
    avatarUrl: u.avatar_url || null,
    program: s?.class?.name ?? s?.college?.name ?? '—',
    section: dash(s?.class?.name),
    semesterLabel: dash(s?.semester?.name),
    rollNo: dash(s?.roll_number),
    personal: {
      dateOfBirth: '—',
      gender: '—',
      email: dash(u.email),
      phone: '—',
      address: '—',
    },
    phoneRaw: '',
    academic: {
      batch: formatBatch(s?.batch?.title?.replace(/^\D+/, '')),
      campus: s?.college?.name ?? '—',
      mentor: mentorName,
    },
    bloodGroup: null,
    guardians: [],
    emergency: null,
    updatedLabel: null,
  };
}

/** Account menu from the profile. Fees, dues and tickets have no IST API: none shown. */
/** The Account card's identity: name, programme · section · semester. */
function accountStudent(student: StudentProfile): AccountSummary['student'] {
  const known = (v: string) => (v && v !== '—' ? v : null);
  const sem = known(student.semesterLabel)?.replace(/^semester\s*/i, 'Sem ');
  const section = known(student.section);
  return {
    fullName: student.fullName,
    initials: student.initials,
    program: student.program,
    campus: student.academic.campus,
    rollNo: student.rollNo,
    detail: [
      known(student.program),
      section ? `Section ${section.replace(/^section\s*/i, '')}` : null,
      sem,
    ]
      .filter(Boolean)
      .join(' · '),
  };
}

export function toAccountFromProfile(student: StudentProfile): AccountSummary {
  return {
    student: accountStudent(student),
    feeDue: null,
    duesCount: 0,
    passwordLabel: 'Keep your account secure',
    openTickets: 0,
  };
}
