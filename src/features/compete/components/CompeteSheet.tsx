import React, { type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardHeight } from '@hooks/useKeyboardHeight';
import { makeStyles } from '@theme';
import { CloseButton, Text } from '@ui';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** small line above the title ("Optional referral") */
  overline?: string;
  children: ReactNode;
  testID?: string;
};

/**
 * Bottom sheet driven by `open`, built on React Native's Modal (the gorhom
 * BottomSheetModal never presented on this RN version). Dimmed backdrop (tap to
 * close), rounded top, scrolls when tall. Content mounts only while open, so
 * each opening starts fresh.
 */
export function CompeteSheet({
  open,
  onClose,
  title,
  overline,
  children,
  testID,
}: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View
        style={[
          styles.root,
          { paddingTop: insets.top + 24, paddingBottom: keyboard },
        ]}
      >
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <View style={styles.sheet} testID={testID}>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.body,
              { paddingBottom: insets.bottom + 16 },
            ]}
          >
            <View style={styles.header}>
              <View style={styles.headerText}>
                {overline ? (
                  <Text variant="overline" color="textSecondary">
                    {overline}
                  </Text>
                ) : null}
                <Text variant="title" accessibilityRole="header">
                  {title}
                </Text>
              </View>
              <CloseButton
                onPress={onClose}
                accessibilityLabel="Close"
                testID={testID ? `${testID}.close` : undefined}
              />
            </View>
            {open ? children : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(t => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(16, 24, 40, 0.5)' },
  sheet: {
    backgroundColor: t.colors.surface,
    borderTopLeftRadius: t.radii.xl - 4,
    borderTopRightRadius: t.radii.xl - 4,
    maxHeight: '100%',
    overflow: 'hidden',
  },
  body: {
    gap: t.space.lg,
    paddingHorizontal: 20,
    paddingTop: t.space.xl,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: t.space.md },
  headerText: { flex: 1, gap: t.space.xxs },
}));
