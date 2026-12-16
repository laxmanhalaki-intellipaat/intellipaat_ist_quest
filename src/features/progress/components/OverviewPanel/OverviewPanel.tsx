import React from 'react';
import { ShieldCheck } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, Text, Touchable } from '@ui';
import type { ProgressOverview } from '../../models/progress.types';
import { ActivityHeatmap } from '../ActivityHeatmap';
import { Tag, useProto } from '../proto';

/** Overview tab (prototype `.split`, stacked on phones): activity heatmap + verified achievements timeline. */
export function OverviewPanel({
  data,
  onOpenAchievement,
}: {
  data: ProgressOverview;
  /** opens a Passport achievement */
  onOpenAchievement?: (achievementId: string) => void;
}) {
  const styles = useStyles();
  const p = useProto();
  return (
    <>
      <Card testID="progress.activity">
        <View style={p.sec}>
          <Text variant="title" style={p.sp}>
            Your activity
          </Text>
          <Text variant="caption" color="textSecondary">
            Last 20 weeks
          </Text>
        </View>
        <ActivityHeatmap days={data.activity} />
        <Text variant="caption" color="textSecondary" style={styles.mt10}>
          Darker squares mean more problems solved that day.
        </Text>
      </Card>

      <Card testID="progress.achievements">
        <View style={p.sec}>
          <Text variant="title" style={p.sp}>
            Verified achievements
          </Text>
          <Tag label="In Passport" icon={ShieldCheck} tone="gr" />
        </View>
        {data.achievements.length === 0 ? (
          <Text variant="body" color="textSecondary">
            {data.passportOn
              ? 'Verified levels, contest results and programs you finish show here, and go to your Passport.'
              : 'Your Passport is not switched on yet.'}
          </Text>
        ) : (
          <View style={styles.tl}>
            <View style={styles.line} />
            {data.achievements.map((a, i) => (
              <Touchable
                key={a.id}
                disabled={!onOpenAchievement}
                onPress={() => onOpenAchievement?.(a.id)}
                accessibilityRole="button"
                accessibilityLabel={`${a.title}, ${a.date}`}
                style={[
                  styles.item,
                  i === data.achievements.length - 1 && styles.last,
                ]}
                testID={`progress.achievement.${a.id}`}
              >
                <View style={styles.dot}>
                  <View style={styles.dotIn} />
                </View>
                <Text variant="cardTitle">{a.title}</Text>
                <Text color="textSecondary">{a.date}</Text>
              </Touchable>
            ))}
          </View>
        )}
      </Card>
    </>
  );
}

const useStyles = makeStyles(t => ({
  mt10: { marginTop: 10 },
  /** `.tl`: 32 left padding, 2 pt rail at 9, 16 pt dots at -29 */
  tl: { paddingLeft: 32 },
  line: {
    position: 'absolute',
    left: 9,
    top: 10,
    bottom: 10,
    width: 2,
    borderRadius: 2,
    backgroundColor: t.colors.border,
  },
  item: { paddingBottom: 18 },
  last: { paddingBottom: 0 },
  dot: {
    position: 'absolute',
    left: -29,
    top: 3,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: t.colors.success,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotIn: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: t.colors.success,
  },
}));
