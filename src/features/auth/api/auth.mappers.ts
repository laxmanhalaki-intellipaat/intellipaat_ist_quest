import type { QuestAccessRequestStateDto } from '@services/api/quest';
import { toIst } from '@services/api/quest';
import type { AuthTokens } from '@services/storage/secureStorage';
import { initials } from '@utils/string';
import type {
  AccessRequestInfo,
  AccessSummary,
  QuestAccess,
  User,
} from '../models/auth.types';
import type { AccessDto, LoginResponseDto, MeDto } from './auth.dto';

export type Session = { user: User; tokens: AuthTokens };

/** "Test Student"; falls back to first + last name, then the email's name part. */
function displayName(user: LoginResponseDto['user']): string {
  const full =
    user.display_name?.trim() ||
    [user.first_name, user.last_name]
      .map(s => s?.trim())
      .filter(Boolean)
      .join(' ');
  const name = full || user.email.split('@')[0];
  return name.replace(/\b\w/g, c => c.toUpperCase());
}

/** /auth/login (or /auth/refresh) → the signed-in user + both tokens. */
export function toSession(dto: LoginResponseDto): Session {
  const name = displayName(dto.user);
  return {
    user: {
      id: String(dto.user.id),
      name,
      email: dto.user.email,
      initials: initials(name),
      avatarUrl: dto.user.avatar_url || null,
    },
    tokens: { accessToken: dto.access_token, refreshToken: dto.refresh_token },
  };
}

/**
 * allowed → active. Not allowed: `qst_no_access` (class not in the Quest pilot)
 * and `qst_not_student` both mean "not for you yet" → ineligible. A reason
 * containing "suspend" / "paused" → suspended (campus paused access).
 */
export function toAccessStatus(dto: AccessDto): QuestAccess {
  if (dto.allowed) return 'active';
  const reason = `${dto.reason ?? ''}`.toLowerCase();
  return /suspend|pause/.test(reason) ? 'suspended' : 'ineligible';
}

/** "CSE-A · Year 1 · Test Campus Pune" from /me, or null. */
export function toClassLabel(me: MeDto | null): string | null {
  const s = me?.student;
  if (!s) return null;
  const parts = [s.class?.name, s.semester?.name, s.college?.name]
    .map(p => p?.trim())
    .filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

export function toAccess(
  dto: AccessDto,
  me: MeDto | null = null,
  skillCount = 0,
): AccessSummary {
  return {
    status: toAccessStatus(dto),
    message: dto.allowed ? null : dto.message?.trim() || null,
    classLabel: toClassLabel(me),
    skillCount,
  };
}

/** GET /quest/access/request → what the blocked screen shows. */
export function toAccessRequest(
  dto: QuestAccessRequestStateDto,
): AccessRequestInfo {
  const r = dto.request;
  const status: AccessRequestInfo['status'] =
    r?.status === 'pending' ||
    r?.status === 'declined' ||
    r?.status === 'approved'
      ? r.status
      : 'none';
  return {
    status,
    sentLabel: r ? `Sent ${toIst(r.created_at).format('D MMM')}` : null,
    decisionNote: r?.decision_note?.trim() || null,
    canRequest: dto.can_request,
    askAgainOn: dto.can_request_again_at
      ? toIst(dto.can_request_again_at).format('D MMM YYYY')
      : null,
  };
}
