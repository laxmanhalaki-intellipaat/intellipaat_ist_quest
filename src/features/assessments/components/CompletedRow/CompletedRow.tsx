import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';
import type { CompletedAssessment } from '../../models/assessments.types';
import { PButton, useProto } from '../proto';

const FG = {
  success: 'success',
  warning: 'warningText',
  danger: 'danger',
  neutral: 'textPrimary',
} as const;

type Props = {
  item: CompletedAssessment;
  divider: boolean;
  onView: () => void;
  /** diagnostic rows: open the suggested levels */
  onLevels?: () => void;
};

/** Prototype `.lrow` on Completed: title + date, result + note on the right, then "View result" — one row. */
export function CompletedRow({ item, divider, onView, onLevels }: Props) {
  const styles = useStyles();
  const p = useProto();
  return (
    <View
      style={[styles.row, divider && p.divider]}
      testID={`assess.completed.${item.id}`}
    >
      <View style={p.sp}>
        <Text variant="bodyStrong">{item.title}</Text>
        <Text variant="caption" color="textSecondary">
          {item.date}
        </Text>
      </View>
      <View style={styles.right}>
        <Text variant="bodyStrong" color={FG[item.tone]} style={styles.end}>
          {item.result}
        </Text>
        <Text variant="caption" color="textSecondary" style={styles.end}>
          {item.note}
        </Text>
      </View>
      {item.diagnostic && onLevels ? (
        <PButton
          label="See levels"
          small
          onPress={onLevels}
          style={styles.view}
          testID={`assess.completed.${item.id}.levels`}
        />
      ) : item.resultId ? (
        <PButton
          label="View result"
          small
          onPress={onView}
          style={styles.view}
          testID={`assess.completed.${item.id}.view`}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  right: { flexShrink: 1, alignItems: 'flex-end' },
  end: { textAlign: 'right' },
  view: { alignSelf: 'center' },
}));
