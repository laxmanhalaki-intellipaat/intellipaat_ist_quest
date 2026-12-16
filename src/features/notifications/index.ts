// Public API of the notifications feature.
export { NotificationsScreen } from './screens/NotificationsScreen';
export {
  fetchNotifications,
  notificationsReducer,
  selectUnreadNotifications,
} from './store/notifications.slice';
export type { NotificationsState } from './store/notifications.slice';
