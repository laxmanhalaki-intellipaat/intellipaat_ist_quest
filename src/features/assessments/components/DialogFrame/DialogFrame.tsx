import React, { type ReactNode } from 'react';
import { X } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Touchable } from '@ui';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** `.modal > .card` radius 10; the result sheet (`.rgm`) uses 16 */
  radius?: number;
  testID: string;
};

/** Prototype `.modal`: dimmed backdrop (rgba(10,12,30,.5)), 16 inset, centred card up to 92 % high. */
export function DialogFrame({
  visible,
  onClose,
  children,
  radius = 10,
  testID,
}: Props) {
  const styles = useStyles();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <View
          style={[styles.card, { borderRadius: radius }]}
          accessibilityViewIsModal
          testID={testID}
        >
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** `.x`: 40 × 40 bordered close button (radius 12). `bare` = the result sheet's `.rg-x` (34, no border). */
export function CloseX({
  onPress,
  bare,
  testID,
}: {
  onPress: () => void;
  bare?: boolean;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Close"
      style={bare ? styles.xBare : styles.x}
      testID={testID}
    >
      <X size={18} color={bare ? colors.textSecondary : colors.textPrimary} />
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  root: { flex: 1, justifyContent: 'center', padding: 16 },
  backdrop: { backgroundColor: 'rgba(10, 12, 30, 0.5)' },
  card: {
    maxHeight: '92%',
    backgroundColor: t.colors.surface,
    overflow: 'hidden',
  },
  x: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xBare: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    marginRight: -6,
  },
}));
