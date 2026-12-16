import React from 'react';
import { Check, Play } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, ProgressRing, Text, Touchable } from '@ui';
import { planSummary } from '../../api/today.mappers';
import type { PlanStep } from '../../models/today.types';
import { Tag } from '../Tag';

type Props = {
  plan: PlanStep[];
  onToggle: (index: number) => void;
  onAction: (step: PlanStep) => void;
};

/** "Your plan for today": 3 steps, tick to mark done, the next open one highlighted. */
export function PlanCard({ plan, onToggle, onAction }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const done = plan.filter(s => s.done).length;
  const nowIndex = plan.findIndex(s => !s.done);

  return (
    <Card style={styles.card} testID="today.plan">
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text variant="headline" accessibilityRole="header">
            Your plan for today
          </Text>
          <Text
            variant="body"
            color="textSecondary"
            style={styles.summary}
            testID="today.plan.summary"
          >
            {planSummary(plan)}
          </Text>
        </View>
        <ProgressRing
          value={plan.length ? done / plan.length : 0}
          size={84}
          stroke={9}
          label={<Text variant="headline">{`${done}/${plan.length}`}</Text>}
          accessibilityLabel={`${done} of ${plan.length} steps done`}
          testID="today.plan.ring"
        />
      </View>

      {plan.map((step, i) => {
        const isNow = i === nowIndex;
        return (
          <View
            key={step.id}
            style={[
              styles.step,
              isNow && styles.stepNow,
              step.done && styles.stepDone,
            ]}
            testID={`today.plan.step.${i}`}
          >
            <Touchable
              onPress={() => onToggle(i)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: step.done }}
              accessibilityLabel={`${step.title}. ${
                step.done ? 'Mark not done' : 'Mark done'
              }`}
              style={[
                styles.num,
                isNow && styles.numNow,
                step.done && styles.numDone,
              ]}
              testID={`today.plan.tick.${i}`}
            >
              {step.done ? (
                <Check size={18} color={colors.onPrimary} strokeWidth={2} />
              ) : (
                <Text
                  variant="bodyStrong"
                  color={isNow ? 'onPrimary' : 'textSecondary'}
                >
                  {i + 1}
                </Text>
              )}
            </Touchable>
            <View style={styles.flex}>
              <Text
                variant="cardTitle"
                color={step.done ? 'textSecondary' : 'textPrimary'}
                style={step.done && styles.struck}
              >
                {step.title}
              </Text>
              <Text variant="body" color="textSecondary" style={styles.desc}>
                {step.description}
              </Text>
              <View style={styles.tags}>
                {step.tags.map(tag => (
                  <Tag key={tag.label} label={tag.label} tone={tag.tone} />
                ))}
              </View>
              {step.done ? null : (
                <Button
                  label={step.action.label}
                  // web: the current step is the orange button with a play icon
                  variant={isNow ? 'primary' : 'primaryOutline'}
                  icon={isNow ? Play : undefined}
                  onPress={() => onAction(step)}
                  style={styles.action}
                  testID={`today.plan.action.${i}`}
                />
              )}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  // prototype .card.plan: steps 12 apart (card padding = @ui Card default)
  card: { gap: t.space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  summary: { marginTop: t.space.xs },
  // .step: 16 padding, r16, 1px line border; .now: orange border; .done: soft fill
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: t.space.lg,
    padding: t.space.lg,
    borderRadius: t.radii.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  stepNow: { borderColor: t.colors.primary },
  stepDone: {
    backgroundColor: t.colors.surfaceMuted,
    borderColor: 'transparent',
  },
  // .n: 36 soft disc, 14 / 900 number
  num: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surfaceMuted,
  },
  numNow: { backgroundColor: t.colors.primary },
  numDone: { backgroundColor: t.colors.success },
  struck: { textDecorationLine: 'line-through' },
  desc: { marginTop: t.space.xs },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: t.space.sm,
    marginTop: 6,
  },
  action: { alignSelf: 'flex-start', marginTop: t.space.lg },
}));
