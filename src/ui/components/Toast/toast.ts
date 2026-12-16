import {
  ArrowDownToLine,
  Mail,
  Trash2,
  WifiOff,
  type LucideIcon,
} from 'lucide-react-native';
import ToastLib from 'react-native-toast-message';
import { motion } from '@theme';
import type { ToastAction, ToastVariant } from './ToastMessage';

/** Custom toast type registered by <ToastHost />. */
export const APP_TOAST_TYPE = 'app';

/**
 * aboveTabBar: 16 pt above the tab bar (tab screens, the default).
 * bottom: 16 pt above the bottom safe area (stack screens without a tab bar).
 */
export type ToastPlacement = 'aboveTabBar' | 'bottom';

export type ShowToastOptions = {
  message: string;
  variant?: ToastVariant;
  icon?: LucideIcon;
  action?: ToastAction;
  /** ms; 4 s by default */
  duration?: number;
  placement?: ToastPlacement;
};

export type AppToastProps = Pick<
  ShowToastOptions,
  'variant' | 'icon' | 'action'
>;

// Kept in sync with the safe-area insets by <ToastHost />.
const offsets: Record<ToastPlacement, number> = { aboveTabBar: 80, bottom: 16 };

/** @internal Called by <ToastHost /> when the safe-area insets change. */
export function setToastOffsets(next: Record<ToastPlacement, number>) {
  Object.assign(offsets, next);
}

export function showToast({
  message,
  variant = 'success',
  icon,
  action,
  duration = motion.toastDuration,
  placement = 'aboveTabBar',
}: ShowToastOptions) {
  const props: AppToastProps = { variant, icon, action };
  ToastLib.show({
    type: APP_TOAST_TYPE,
    text1: message,
    position: 'bottom',
    bottomOffset: offsets[placement],
    visibilityTime: duration,
    props,
  });
}

type Opts = Omit<ShowToastOptions, 'message' | 'variant'>;

/** Imperative API: toast.success('Saved'), toast.error('Failed', { action }) … */
export const toast = {
  show: showToast,
  success: (message: string, opts?: Opts) =>
    showToast({ ...opts, message, variant: 'success' }),
  error: (message: string, opts?: Opts) =>
    showToast({ ...opts, message, variant: 'error' }),
  warning: (message: string, opts?: Opts) =>
    showToast({ ...opts, message, variant: 'warning' }),
  neutral: (message: string, opts?: Opts) =>
    showToast({ ...opts, message, variant: 'neutral' }),
  hide: () => ToastLib.hide(),
};

const action = (label: string, onPress?: () => void) =>
  onPress ? { label, onPress } : undefined;

/** The app's standard toasts (copy + icon as in the Toasts design). */
export const toastPresets = {
  // Success
  eventAdded: () => toast.success('Event added to your calendar'),
  notificationsRead: () => toast.success('All notifications marked as read'),
  receiptDownloaded: () =>
    toast.success('Receipt downloaded', { icon: ArrowDownToLine }),
  replySent: (ticketId: string) =>
    toast.success(`Reply sent · Ticket #${ticketId}`, { icon: Mail }),

  // With undo
  eventDeleted: (onUndo?: () => void) =>
    toast.neutral('Event deleted', {
      icon: Trash2,
      action: action('Undo', onUndo),
    }),

  // Error / status
  offline: (onRetry?: () => void) =>
    toast.error("You're offline. Showing saved data.", {
      icon: WifiOff,
      action: action('Retry', onRetry),
    }),
  submitFailed: (onRetry?: () => void) =>
    toast.error("Couldn't submit. Check your connection.", {
      action: action('Retry', onRetry),
    }),
  paymentVerifying: () =>
    toast.warning('Payment is being verified · up to 30 min'),
};
