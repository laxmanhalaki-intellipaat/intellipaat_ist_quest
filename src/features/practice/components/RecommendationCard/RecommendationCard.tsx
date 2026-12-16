import React from 'react';
import {
  CalendarDays,
  Flame,
  Target,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import { featureFlags } from '@config/featureFlags';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, Touchable } from '@ui';
import type { Pick, PickIcon } from '../../models/practice.types';
import { DIFF_COLOR, Tag } from '../Proto';

const ICON: Record<PickIcon, LucideIcon> = {
  calendar: CalendarDays,
  flame: Flame,
  target: Target,
};

type Props = { pick: Pick; onOpen: () => void };

/**
 * A "For you" card, like the web's `.qst-pick`: kicker, title, meta line,
 * grey badges and a full-width outline button.
 */
export function RecommendationCard({ pick, onOpen }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const Icon = ICON[pick.icon];
  // no coding on the phone: a new problem opens read only
  const cta =
    pick.action.kind === 'problem' && !featureFlags.mobileCoding
      ? 'View problem'
      : pick.cta;
  return (
    <Card style={styles.card} testID={`practice.pick.${pick.key}`}>
      <Touchable
        onPress={onOpen}
        accessibilityRole="button"
        style={styles.body}
      >
        <View style={styles.why}>
          <Icon size={15} color={colors.secondary} />
          <Text variant="captionStrong" color="secondary">
            {pick.kicker}
          </Text>
        </View>
        <Text variant="title">{pick.title}</Text>
        <View style={styles.meta}>
          {pick.difficulty ? (
            <Text variant="body" color={DIFF_COLOR[pick.difficulty]}>
              {pick.difficulty}
            </Text>
          ) : null}
          {pick.meta ? (
            <Text variant="body" color="textSecondary">
              {pick.difficulty ? `· ${pick.meta}` : pick.meta}
            </Text>
          ) : null}
        </View>
        {pick.tags.length ? (
          <View style={styles.tags}>
            {pick.tags.map(t => (
              <Tag key={t} label={t} />
            ))}
          </View>
        ) : null}
      </Touchable>
      <Button
        label={cta}
        variant="primaryOutline"
        onPress={onOpen}
        testID={`practice.pick.open.${pick.key}`}
      />
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  card: { gap: 12 },
  body: { gap: 10 },
  why: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
}));
