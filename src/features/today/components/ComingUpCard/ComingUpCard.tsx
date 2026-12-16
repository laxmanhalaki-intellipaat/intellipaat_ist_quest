import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Button, Card, LinkButton, Text } from '@ui';
import type { ComingUpItem } from '../../models/today.types';

type Props = {
  items: ComingUpItem[];
  onAction: (item: ComingUpItem) => void;
  onSeeAll: () => void;
};

/** Contests, deadlines, meetings and checkpoints, soonest first. */
export function ComingUpCard({ items, onAction, onSeeAll }: Props) {
  const styles = useStyles();
  return (
    <Card testID="today.comingUp">
      <View style={styles.sec}>
        <Text variant="headline" accessibilityRole="header" style={styles.flex}>
          Coming up
        </Text>
        <LinkButton
          label="All events"
          chevron
          onPress={onSeeAll}
          testID="today.comingUp.all"
        />
      </View>
      {items.length === 0 ? (
        <Text variant="body" color="textSecondary">
          Nothing scheduled. Enjoy the quiet week.
        </Text>
      ) : (
        items.map((item, i) => (
          <View
            key={item.id}
            style={[styles.row, i < items.length - 1 && styles.divider]}
            testID={`today.comingUp.${item.id}`}
          >
            <View style={[styles.date, item.live && styles.dateLive]}>
              <Text variant="dateLabel" color="textSecondary">
                {item.dayLabel}
              </Text>
              <Text
                variant={item.live ? 'captionStrong' : 'dateNumber'}
                color={item.live ? 'danger' : 'textPrimary'}
              >
                {item.dateLabel}
              </Text>
            </View>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{item.title}</Text>
              <Text variant="caption" color="textSecondary">
                {item.subtitle}
              </Text>
            </View>
            <Button
              label={item.action.label}
              size="sm"
              variant={item.action.primary ? 'primary' : 'outline'}
              onPress={() => onAction(item)}
              testID={`today.comingUp.${item.id}.action`}
            />
          </View>
        ))
      )}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  // .ev: 12 vertical padding, 14 gap, 1px line between rows
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: t.space.md,
  },
  divider: {
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  // .date: 52 wide, soft tile, r12
  date: {
    width: 52,
    paddingVertical: 6,
    borderRadius: t.radii.md,
    alignItems: 'center',
    backgroundColor: t.colors.surfaceMuted,
  },
  dateLive: { backgroundColor: t.colors.dangerSoft },
  flex: { flex: 1 },
}));
