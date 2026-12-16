import React from 'react';
import { LogIn } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';

type Props = { onPress: () => void; busy?: boolean };

/** [⇦] Logout · Sign out of this device */
export function LogoutButton({ onPress, busy }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card clip>
      <Touchable
        onPress={onPress}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Logout, sign out of this device"
        style={styles.row}
        testID="account.logout"
      >
        <View style={styles.icon}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            // the design's icon is an arrow going *into* a door, mirrored
            <LogIn size={20} color={colors.danger} style={styles.mirror} />
          )}
        </View>
        <View style={styles.flex}>
          <Text variant="cardTitle" color="danger">
            Logout
          </Text>
          <Text variant="bodyLarge" color="textBody">
            Sign out of this device
          </Text>
        </View>
      </Touchable>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.lg,
    paddingHorizontal: t.layout.cardPaddingX,
    paddingVertical: t.layout.cardPaddingY,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: t.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.dangerSoft,
  },
  mirror: { transform: [{ scaleX: -1 }] },
  flex: { flex: 1, gap: 2 },
}));
