import type { AppNotification } from '../models/notifications.types';

/** Prototype sample data (IST-Quest-Platform-v6.html, A.notif). */
export const buildNotifications = (): AppNotification[] => [
  {
    id: 'n1',
    icon: 'zap',
    tone: 'or',
    title: "Today's daily quest is live",
    time: '8:00 AM',
    unread: true,
    target: { kind: 'quest', questId: 'q1', problemId: '1' },
  },
  {
    id: 'n2',
    icon: 'message',
    tone: 'pu',
    title: 'Neha replied on "Fix date parsing in csv importer"',
    time: '11:20 AM',
    unread: true,
    target: { kind: 'programTask', taskId: 't2' },
  },
  {
    id: 'n3',
    icon: 'clipboard',
    tone: 'am',
    title: 'DSA weekly checkpoint is open until Wed, 6:00 PM',
    time: 'Yesterday',
    unread: false,
    target: { kind: 'assessments' },
  },
  {
    id: 'n4',
    icon: 'trophy',
    tone: 'gr',
    title: 'Drill #13 result is final: 7th place',
    time: 'Yesterday',
    unread: false,
    target: { kind: 'compete' },
  },
];
