import React, { type ReactNode } from 'react';
import { X } from 'lucide-react-native';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Touchable } from '@ui';
import { P, T } from './proto';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** .rgm dialogs are 16 radius; plain .card dialogs 10 */
  rounded?: 'rgm' | 'card';
  /** pinned under the scrolling body (.rg-ft) */
  footer?: ReactNode;
  testID?: string;
};

/** .modal: centred card over rgba(10,12,30,.5), 16 padding around it. */
export function ProtoModal({
  visible,
  onClose,
  children,
  rounded = 'card',
  footer,
  testID,
}: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <View
          style={[styles.card, rounded === 'rgm' && styles.rgm]}
          testID={testID}
        >
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** .rg-x (borderless 34) or .x (40, line border, radius 12) close button */
export function CloseX({
  onPress,
  kind = 'rg',
  testID,
}: {
  onPress: () => void;
  kind?: 'rg' | 'x';
  testID?: string;
}) {
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel="Close"
      style={kind === 'rg' ? styles.rgx : styles.x}
      testID={testID}
    >
      <X size={18} color={P.mut} />
    </Touchable>
  );
}

/** Plain dialog header: h2 + close (padding 24 dialogs). */
export function ModalTitle({
  title,
  onClose,
}: {
  title: string;
  onClose?: () => void;
}) {
  return (
    <View style={styles.titleRow}>
      <Text style={[T.h2, styles.flex]}>{title}</Text>
      {onClose ? <CloseX kind="x" onPress={onClose} /> : null}
    </View>
  );
}

/** .rg-ft: light footer bar with a top hairline. */
export function ModalFooter({ children }: { children: ReactNode }) {
  return <View style={styles.footer}>{children}</View>;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 30, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: P.card,
    borderRadius: 10,
    maxHeight: '100%',
    overflow: 'hidden',
  },
  rgm: { borderRadius: 16 },
  x: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rgx: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    marginRight: -6,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 20,
    paddingHorizontal: 24,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: P.line2,
    backgroundColor: P.footer,
  },
});
