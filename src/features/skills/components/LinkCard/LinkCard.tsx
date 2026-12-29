import React from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable } from '@ui';

type Props = {
  icon: LucideIcon;
  title: string;
  text: string;
  /** a second, stronger line ("Find my level suggested L2") */
  note?: string | null;
  onPress: () => void;
  testID: string;
};

/** Card that opens another screen: icon tile, title, text, chevron. */
export function LinkCard({
  icon: Icon,
  title,
  text,
  note,
  onPress,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, text, note].filter(Boolean).join('. ')}
      testID={testID}
    >
      <Card style={styles.card}>
        <View style={styles.icon}>
          <Icon size={20} color={colors.secondary} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{title}</Text>
          <Text variant="caption" color="textSecondary">
            {text}
          </Text>
          {note ? (
            <Text variant="captionStrong" testID={`${testID}.note`}>
              {note}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={18} color={colors.textPrimary} />
      </Card>
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  card: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.secondarySoft,
  },
  flex: { flex: 1, gap: 2 },
}));
