import { coreApi } from '@services/api/quest';
import type { AppNotification } from '../models/notifications.types';
import { toNotification } from './notifications.mappers';

export const notificationsApi = {
  /** GET /notifications (ist-core, shared with the IST web notification centre). */
  list: async (): Promise<AppNotification[]> =>
    (await coreApi.notifications({ per_page: 50 })).items.map(n =>
      toNotification(n),
    ),
  /** POST /notifications/{id}/read */
  markRead: async (id: string): Promise<void> => {
    await coreApi.markNotificationRead(id);
  },
  /** POST /notifications/read-all */
  markAllRead: async (): Promise<void> => {
    await coreApi.markAllNotificationsRead();
  },
};
