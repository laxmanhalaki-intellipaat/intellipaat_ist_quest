import React, { type ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';

type Props = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** 'center' for steppers/chips, 'top' for links next to a two-line header */
  align?: 'center' | 'top';
  testID?: string;
};

export function SectionHeader({
  title,
  subtitle,
  right,
  align = 'center',
  testID,
}: Props) {
  const styles = useStyles();
  return (
    <View style={[styles.row, align === 'top' && styles.top]} testID={testID}>
      <View style={styles.texts}>
        <Text variant="title" accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textSecondary" style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
  top: { alignItems: 'flex-start' },
  texts: { flex: 1 },
  subtitle: { marginTop: t.space.xxs },
}));
