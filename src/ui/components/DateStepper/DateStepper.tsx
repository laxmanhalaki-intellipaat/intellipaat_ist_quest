import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';
import { IconButton } from '../IconButton';

type Props = {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  /** e.g. jump back to today */
  onPressLabel?: () => void;
  prevLabel?: string;
  nextLabel?: string;
  testID?: string;
};

/** ‹ Today › */
export function DateStepper({
  label,
  onPrev,
  onNext,
  onPressLabel,
  prevLabel = 'Previous day',
  nextLabel = 'Next day',
  testID = 'dateStepper',
}: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <IconButton
        icon={ChevronLeft}
        accessibilityLabel={prevLabel}
        onPress={onPrev}
        testID={`${testID}.prev`}
      />
      <Touchable
        onPress={onPressLabel}
        disabled={!onPressLabel}
        feedback={onPressLabel ? 'opacity' : 'none'}
        accessibilityRole={onPressLabel ? 'button' : 'text'}
        accessibilityLiveRegion="polite"
        style={styles.label}
      >
        <Text variant="label" color="textBody" testID={`${testID}.label`}>
          {label}
        </Text>
      </Touchable>
      <IconButton
        icon={ChevronRight}
        accessibilityLabel={nextLabel}
        onPress={onNext}
        testID={`${testID}.next`}
      />
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  label: { minWidth: 48, alignItems: 'center' },
}));
