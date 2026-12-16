import React from 'react';
import { Check, Clock, Info, X, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

export type ToastVariant = 'success' | 'error' | 'warning' | 'neutral';

export type ToastAction = {
  /** "Undo", "Retry" */
  label: string;
  onPress: () => void;
};

export type ToastMessageProps = {
  message: string;
  /** Sets the icon disc colour and the default icon. */
  variant?: ToastVariant;
  /** Overrides the variant's default icon (e.g. Download, Mail, WifiOff). */
  icon?: LucideIcon;
  /** Orange text button on the right: "Undo" / "Retry". */
  action?: ToastAction;
  testID?: string;
};

const variants: Record<ToastVariant, { disc: ColorToken; icon: LucideIcon }> = {
  success: { disc: 'toastSuccess', icon: Check },
  error: { disc: 'toastError', icon: X },
  warning: { disc: 'toastWarning', icon: Clock },
  neutral: { disc: 'toastNeutral', icon: Info },
};

const DISC = 28;
const ICON = 16;

/** Dark toast pill: coloured icon disc · message · optional Undo / Retry. */
export function ToastMessage({
  message,
  variant = 'success',
  icon,
  action,
  testID = 'toast',
}: ToastMessageProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const v = variants[variant];
  const Icon = icon ?? v.icon;

  return (
    <View
      style={styles.toast}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      <View
        style={[styles.disc, { backgroundColor: colors[v.disc] }]}
        testID={`${testID}.icon`}
      >
        <Icon size={ICON} color={colors.toastText} strokeWidth={2.5} />
      </View>
      <Text
        variant="bodyLarge"
        color="toastText"
        numberOfLines={2}
        style={styles.message}
      >
        {message}
      </Text>
      {action ? (
        <Touchable
          onPress={action.onPress}
          accessibilityLabel={action.label}
          style={styles.action}
          testID={`${testID}.action`}
        >
          <Text variant="button" color="toastAction">
            {action.label}
          </Text>
        </Touchable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 54,
    marginHorizontal: t.layout.screenPaddingX,
    paddingLeft: 14,
    paddingRight: t.space.lg,
    paddingVertical: t.space.md,
    borderRadius: t.radii.md,
    backgroundColor: t.colors.toastBg,
    ...t.shadows.raised,
  },
  disc: {
    width: DISC,
    height: DISC,
    borderRadius: t.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { flex: 1 },
  action: { marginLeft: t.space.xs },
}));
