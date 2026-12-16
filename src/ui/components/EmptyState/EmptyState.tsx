import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '../../primitives/Text';

type Props = {
  title: string;
  message?: string;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function EmptyState({
  title,
  message,
  icon: Icon,
  style,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.box, style]} testID={testID}>
      {Icon && <Icon size={22} color={colors.textMuted} />}
      <Text variant="bodyStrong" color="textBody" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="caption" color="textSecondary" align="center">
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.space.xs,
    paddingVertical: t.space.md,
  },
}));
