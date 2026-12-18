import { sample } from '@services/api/quest/__samples__';
import {
  notificationTime,
  toNotification,
  toTarget,
} from '../notifications.mappers';

const NOW = Date.parse('2026-12-14T10:30:00+00:00');

describe('notifications mappers (real /notifications sample)', () => {
  it('maps web links to app screens', () => {
    expect(toTarget('/quest/mini-quests')).toEqual({
      kind: 'practice',
      tab: 'quests',
    });
    expect(toTarget('/quest/mini-quests/4')).toEqual({
      kind: 'quest',
      questId: '4',
    });
    expect(toTarget('/quest/assignments/1')).toEqual({
      kind: 'assignment',
      assignmentId: '1',
    });
    expect(toTarget('/mini-quests/12?from=mail')).toEqual({
      kind: 'quest',
      questId: '12',
    });
    expect(toTarget('/programs')).toEqual({ kind: 'programs' });
    expect(toTarget('/passport/achievements/2')).toEqual({
      kind: 'passport',
      achievementId: '2',
    });
    expect(toTarget('/passport')).toEqual({ kind: 'passport' });
    expect(toTarget('/rewards')).toEqual({ kind: 'progress', tab: 'xp' });
    expect(toTarget('/startup/my')).toEqual({ kind: 'none' });
    expect(toTarget(null)).toEqual({ kind: 'none' });
  });

  it('formats the time in India time', () => {
    expect(notificationTime('2026-12-14T04:30:00+00:00', NOW)).toBe('10:00 AM');
    expect(notificationTime('2026-12-13T05:30:00+00:00', NOW)).toBe(
      'Yesterday',
    );
  });

  it('maps unread and body', () => {
    const n = toNotification(sample('notifications').items[0], NOW);
    expect(n).toMatchObject({ id: '18', unread: true, icon: 'trophy' });
    expect(n.body).toBeTruthy();
  });
});
