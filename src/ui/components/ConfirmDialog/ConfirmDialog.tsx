import React, { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';
import { Button } from '../Button';

export type ConfirmDialogTone = 'danger' | 'primary' | 'secondary';

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  /** Extra content between the message and the buttons */
  children?: ReactNode;
  /** Shown in a tinted disc above the title */
  icon?: LucideIcon;
  /** Flip the icon horizontally (e.g. LogIn → "log out" arrow) */
  iconMirrored?: boolean;
  /** danger: red disc + red confirm button */
  tone?: ConfirmDialogTone;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Cancel button, backdrop tap and Android back */
  onCancel: () => void;
  /** Spinner on the confirm button; cancelling is disabled meanwhile */
  loading?: boolean;
  testID?: string;
};

const TONES: Record<
  ConfirmDialogTone,
  { disc: ColorToken; icon: ColorToken; button: 'danger' | 'primary' }
> = {
  danger: { disc: 'dangerSubtle', icon: 'danger', button: 'danger' },
  primary: { disc: 'primarySoft', icon: 'primary', button: 'primary' },
  /** purple disc, orange confirm button */
  secondary: { disc: 'secondarySoft', icon: 'secondary', button: 'primary' },
};

const DISC = 56;

/** Centered confirmation card: icon disc · title · message · Cancel | Confirm. */
export function ConfirmDialog({
  visible,
  title,
  message,
  children,
  icon: Icon,
  iconMirrored,
  tone = 'danger',
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  loading,
  testID = 'confirmDialog',
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const t = TONES[tone];
  const cancel = loading ? undefined : onCancel;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => cancel?.()}
    >
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={cancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          testID={`${testID}.backdrop`}
        />
        <View
          style={styles.card}
          accessibilityViewIsModal
          accessibilityRole="alert"
          testID={testID}
        >
          {Icon ? (
            <View style={[styles.disc, { backgroundColor: colors[t.disc] }]}>
              <Icon
                size={24}
                color={colors[t.icon]}
                strokeWidth={2.2}
                style={iconMirrored ? styles.mirror : undefined}
              />
            </View>
          ) : null}
          <Text
            variant="headline"
            align="center"
            accessibilityRole="header"
            style={Icon ? styles.titleWithIcon : undefined}
          >
            {title}
          </Text>
          {message ? (
            <Text
              variant="bodyLarge"
              color="textSecondary"
              align="center"
              style={styles.message}
            >
              {message}
            </Text>
          ) : null}
          {children}
          <View style={styles.actions}>
            <Button
              label={cancelLabel}
              variant="outline"
              onPress={onCancel}
              disabled={loading}
              style={[styles.button, styles.cancel]}
              testID={`${testID}.cancel`}
            />
            <Button
              label={confirmLabel}
              variant={t.button}
              onPress={onConfirm}
              loading={loading}
              style={styles.button}
              testID={`${testID}.confirm`}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(t => ({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: t.space.xl,
  },
  backdrop: { backgroundColor: t.colors.overlay },
  card: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 20,
    borderRadius: t.radii.lg,
    backgroundColor: t.colors.surface,
    ...t.shadows.raised,
  },
  disc: {
    width: DISC,
    height: DISC,
    borderRadius: t.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mirror: { transform: [{ scaleX: -1 }] },
  titleWithIcon: { marginTop: 20 },
  message: { marginTop: t.space.sm },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: t.space.xl,
    alignSelf: 'stretch',
  },
  button: { flex: 1, height: 46 },
  cancel: { borderColor: t.colors.borderStrong },
}));
