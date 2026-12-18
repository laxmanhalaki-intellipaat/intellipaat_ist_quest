import type { ID } from '../../../types/common';

/** Where tapping a notification goes. */
export type NotificationTarget =
  /** the quest overview (Quest screen) */
  | { kind: 'quest'; questId: ID }
  /** the assignment overview (Assignment screen) */
  | { kind: 'assignment'; assignmentId: ID }
  | { kind: 'programTask'; taskId: ID }
  | { kind: 'assessments' }
  | { kind: 'compete' }
  /** Practice tab (`quests` = Daily quests) */
  | { kind: 'practice'; tab?: 'quests' }
  | { kind: 'programs' }
  | { kind: 'mentor' }
  /** the Passport, or one achievement on it (/passport/achievements/{id}) */
  | { kind: 'passport'; achievementId?: ID }
  /** Progress tab (`xp` = XP history) */
  | { kind: 'progress'; tab?: 'xp' }
  /** a web-only page (Startup, Creator…): nothing to open in Quest */
  | { kind: 'none' };

export type NotificationIcon = 'zap' | 'message' | 'clipboard' | 'trophy';

export type AppNotification = {
  id: ID;
  icon: NotificationIcon;
  /** prototype icon tint (icons are hidden by the prototype's plain pass) */
  tone: 'or' | 'pu' | 'am' | 'gr';
  title: string;
  /** longer text from the server (not shown by the prototype's list) */
  body?: string | null;
  /** "8:00 AM", "Yesterday" */
  time: string;
  unread: boolean;
  target: NotificationTarget;
};
