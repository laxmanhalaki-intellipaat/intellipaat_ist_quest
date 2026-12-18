import type { NotificationDto } from '@services/api/quest';
import { toIst } from '@services/api/quest';
import type {
  AppNotification,
  NotificationIcon,
  NotificationTarget,
} from '../models/notifications.types';

/** "8:00 AM" today · "Yesterday" · "Fri, 11 Dec" (India time). */
export function notificationTime(iso: string, now = Date.now()): string {
  const d = toIst(iso);
  const days = toIst(now).startOf('day').diff(d.startOf('day'), 'day');
  if (days <= 0) return d.format('h:mm A');
  if (days === 1) return 'Yesterday';
  return d.format('ddd, D MMM');
}

/**
 * The web path in `deep_link` → an app screen. Paths without a screen in
 * Quest (Startup, Creator…) open nothing.
 */
export function toTarget(link: string | null): NotificationTarget {
  const path = (link ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
  const quest = /^\/(?:quest\/)?mini-quests\/(\d+)/.exec(path);
  if (quest) return { kind: 'quest', questId: quest[1] };
  const assignment = /^\/(?:quest\/)?assignments\/(\d+)/.exec(path);
  if (assignment) return { kind: 'assignment', assignmentId: assignment[1] };
  if (/^\/(quest\/)?mini-quests/.test(path))
    return { kind: 'practice', tab: 'quests' };
  if (/^\/(quest\/)?(problems|practice)/.test(path))
    return { kind: 'practice' };
  if (/^\/(quest\/)?(contests|compete|hackathons)/.test(path))
    return { kind: 'compete' };
  if (/^\/(quest\/)?(programs|icpc)/.test(path)) return { kind: 'programs' };
  if (/^\/(quest\/)?assessments/.test(path)) return { kind: 'assessments' };
  if (/^\/(quest\/)?mentor/.test(path)) return { kind: 'mentor' };
  const achievement = /^\/passport(?:\/me)?\/achievements\/(\d+)/.exec(path);
  if (achievement) return { kind: 'passport', achievementId: achievement[1] };
  if (/^\/passport/.test(path)) return { kind: 'passport' };
  if (/^\/rewards/.test(path)) return { kind: 'progress', tab: 'xp' };
  return { kind: 'none' };
}

const LOOK: Record<
  string,
  { icon: NotificationIcon; tone: AppNotification['tone'] }
> = {
  quest: { icon: 'zap', tone: 'or' },
  assignment: { icon: 'clipboard', tone: 'pu' },
  practice: { icon: 'zap', tone: 'or' },
  mentor: { icon: 'message', tone: 'pu' },
  assessments: { icon: 'clipboard', tone: 'am' },
  compete: { icon: 'trophy', tone: 'gr' },
  programs: { icon: 'trophy', tone: 'gr' },
  passport: { icon: 'trophy', tone: 'gr' },
  progress: { icon: 'trophy', tone: 'gr' },
};

/** GET /notifications item → a row of the notification centre. */
export function toNotification(
  dto: NotificationDto,
  now = Date.now(),
): AppNotification {
  const target = toTarget(dto.deep_link);
  const look = LOOK[target.kind] ?? { icon: 'message', tone: 'pu' };
  return {
    id: String(dto.id),
    icon: look.icon,
    tone: look.tone,
    title: dto.title,
    body: dto.body || null,
    time: notificationTime(dto.created_at, now),
    unread: !dto.read_at,
    target,
  };
}
