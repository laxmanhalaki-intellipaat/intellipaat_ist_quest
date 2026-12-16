import React, { type ReactNode } from 'react';
import { X } from 'lucide-react-native';
import { Modal, Pressable, View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';
import { XButton } from '../Proto';

/** `.modal > .card` — dimmed backdrop, centred white card, h2 title. */
export function LabModal({
  visible,
  title,
  onClose,
  closeButton,
  children,
  testID,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** show the "×" next to the title (My submissions) */
  closeButton?: boolean;
  children: ReactNode;
  testID?: string;
}) {
  const styles = useStyles();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close"
      >
        <Pressable style={styles.card} onPress={() => {}} testID={testID}>
          <View style={styles.head}>
            <Text style={styles.h2} accessibilityRole="header">
              {title}
            </Text>
            {closeButton ? (
              <XButton
                icon={X}
                label="Close"
                onPress={onClose}
                testID={testID ? `${testID}.close` : undefined}
              />
            ) : null}
          </View>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = makeStyles(t => ({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 30, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    padding: 26,
    borderRadius: 10,
    backgroundColor: t.colors.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  h2: {
    flex: 1,
    ...t.typography.headline,
    color: t.colors.textPrimary,
  },
}));
