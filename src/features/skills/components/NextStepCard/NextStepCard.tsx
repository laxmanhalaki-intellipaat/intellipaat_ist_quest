import React from 'react';
import { Check, Play } from 'lucide-react-native';
import { makeStyles } from '@theme';
import { Button, Card, Text } from '@ui';
import type { NextStep } from '../../utils/levels';
import { Tag } from '../proto/Tag';

type Props = {
  step: NextStep;
  currentLevel: number;
  onPractise: () => void;
  onGoToCurrent: () => void;
};

/** "YOUR NEXT STEP" for the selected level. */
export function NextStepCard({
  step,
  currentLevel,
  onPractise,
  onGoToCurrent,
}: Props) {
  const styles = useStyles();
  return (
    <Card testID="learn.nextStep">
      <Text variant="label" color="primary">
        YOUR NEXT STEP
      </Text>
      <Text
        variant="headline"
        style={styles.title}
        testID="learn.nextStep.title"
      >
        {step.title}
      </Text>
      <Text variant="body" color="textSecondary">
        {step.text}
      </Text>
      {step.action === 'practise' ? (
        <Button
          label="Start practising"
          icon={Play}
          onPress={onPractise}
          style={styles.action}
          testID="learn.nextStep.practise"
        />
      ) : step.action === 'verified' ? (
        <Tag
          label="Verified"
          icon={Check}
          tone="gr"
          style={styles.action}
          testID="learn.nextStep.verified"
        />
      ) : (
        <Button
          label={`Go to L${currentLevel}`}
          variant="outline"
          onPress={onGoToCurrent}
          style={styles.action}
          testID="learn.nextStep.goToCurrent"
        />
      )}
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  // prototype .card.next on phone: plain white card, 24 padding
  title: { marginVertical: 6 },
  action: { alignSelf: 'flex-start', marginTop: 14 },
}));
