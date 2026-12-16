import React from 'react';
import { Check } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '@ui';

export type SetupStep = { title: string; done: string };

type Props = {
  steps: SetupStep[];
  /** how many steps are finished; the next one shows "Working on it" */
  completed: number;
  testID?: string;
};

/** Numbered checklist: done (green check + result), working (spinner), waiting. */
export function SetupSteps({ steps, completed, testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.list} testID={testID}>
      {steps.map((step, i) => {
        const done = i < completed;
        const working = i === completed;
        return (
          <View
            key={step.title}
            style={styles.row}
            accessible
            accessibilityLabel={`${step.title}: ${
              done ? step.done : working ? 'working on it' : 'waiting'
            }`}
            testID={`${testID}.${i}`}
          >
            <View
              style={[
                styles.num,
                done && styles.numDone,
                working && styles.numWorking,
              ]}
            >
              {done ? (
                <Check size={16} color={colors.onPrimary} strokeWidth={2.6} />
              ) : (
                <Text
                  variant="bodyStrong"
                  color={working ? 'onPrimary' : 'textSecondary'}
                >
                  {i + 1}
                </Text>
              )}
            </View>
            <View style={styles.texts}>
              <Text
                variant="subtitle"
                color={done || working ? 'textPrimary' : 'textSecondary'}
              >
                {step.title}
              </Text>
              {done ? (
                <Text variant="body" color="textSecondary">
                  {step.done}
                </Text>
              ) : working ? (
                <View style={styles.working}>
                  <ActivityIndicator size="small" color={colors.secondary} />
                  <Text variant="body" color="textSecondary">
                    Working on it
                  </Text>
                </View>
              ) : (
                <Text variant="body" color="textSecondary">
                  Waiting
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

// prototype .ss: rows 14 above and below, 14 gap, a 34 disc centred on the text
const useStyles = makeStyles(t => ({
  list: {},
  row: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    paddingVertical: 14,
  },
  num: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surfaceMuted,
  },
  numDone: { backgroundColor: t.colors.success },
  numWorking: { backgroundColor: t.colors.secondary },
  texts: { flex: 1, gap: 2 },
  working: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
}));
