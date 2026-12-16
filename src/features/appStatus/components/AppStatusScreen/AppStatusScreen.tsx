import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  ScrollView,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles } from '@theme';
import { Button, Text } from '@ui';

const logo = require('@assets/images/logo_login.png');

type Action = { label: string; onPress: () => void; loading?: boolean };

type Props = {
  illustration: ImageSourcePropType;
  title: string;
  message: string;
  /** small line under the message, e.g. "Back by 1:00 AM" */
  note?: string | null;
  primary: Action;
  /** outlined button under the primary one ("Maybe Later") */
  secondary?: Action;
  /**
   * Android back button: swallowed on blocking screens (maintenance / force
   * update); runs `secondary` on the suggested update.
   */
  onBack?: () => void;
  testID: string;
};

/**
 * Full-screen app status page over the whole app: logo, illustration, title,
 * message and the buttons pinned to the bottom (as in the designs).
 */
export function AppStatusScreen({
  illustration,
  title,
  message,
  note,
  primary,
  secondary,
  onBack,
  testID,
}: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack?.();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top, paddingBottom: insets.bottom + 24 },
      ]}
      accessibilityViewIsModal
      testID={testID}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Image
          source={logo}
          style={styles.logo}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="Intellipaat School of Technology"
        />
        <Image
          source={illustration}
          style={styles.illustration}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
        <Text
          variant="display"
          align="center"
          accessibilityRole="header"
          style={styles.title}
        >
          {title}
        </Text>
        <Text
          variant="bodyLarge"
          color="textSecondary"
          align="center"
          style={styles.message}
        >
          {message}
        </Text>
        {note ? (
          <Text
            variant="bodyStrong"
            align="center"
            style={styles.note}
            testID={`${testID}.note`}
          >
            {note}
          </Text>
        ) : null}
      </ScrollView>

      <View style={styles.actions}>
        <Button
          label={primary.label}
          onPress={primary.onPress}
          loading={primary.loading}
          style={styles.button}
          testID={`${testID}.primary`}
        />
        {secondary ? (
          <Button
            label={secondary.label}
            onPress={secondary.onPress}
            variant="outline"
            style={styles.button}
            testID={`${testID}.secondary`}
          />
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  screen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: t.colors.background,
    paddingHorizontal: t.layout.screenPaddingX + 8,
  },
  content: { flexGrow: 1, alignItems: 'center', paddingTop: 48 },
  // logo_login.png 164 × 46, same size as on the login screen
  logo: { width: 161, height: 45 },
  // illustrations are 320 × 280
  illustration: { width: 280, height: 245, marginTop: 56 },
  title: { marginTop: 40 },
  message: { marginTop: t.space.md, maxWidth: 320 },
  note: { marginTop: t.space.md },
  actions: { gap: t.space.md, paddingTop: t.space.lg },
  button: { height: 52 },
}));
