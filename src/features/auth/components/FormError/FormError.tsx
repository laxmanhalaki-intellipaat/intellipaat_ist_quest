import React from 'react';
import { CircleAlert } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '@ui';

/** The red box under a form (sign-in, password screens) with the server's message. */
export function FormError({
  message,
  testID,
}: {
  message?: string;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <View style={styles.box} accessibilityRole="alert" testID={testID}>
      <CircleAlert size={18} color={colors.danger} />
      <Text variant="bodyLarge" color="dangerText" style={styles.flex}>
        {message}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: t.space.sm,
    padding: t.space.md,
    borderRadius: t.radii.md,
    backgroundColor: t.colors.dangerSoft,
  },
}));
