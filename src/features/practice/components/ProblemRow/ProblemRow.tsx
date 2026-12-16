import React from 'react';
import { Bookmark, Check } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text, Touchable } from '@ui';
import type { Problem } from '../../models/practice.types';
import { rowMeta, STATUS_LABEL } from '../../utils/problems';

type Props = {
  problem: Problem;
  saved: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
  divider?: boolean;
};

/**
 * `.prow` at phone width: status circle · title + meta · bookmark
 * (difficulty and status columns are hidden below 700 px in the prototype).
 */
export function ProblemRow({
  problem: p,
  saved,
  onOpen,
  onToggleSave,
  divider,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${p.title}, ${p.difficulty}, ${
        STATUS_LABEL[p.status]
      }`}
      style={[styles.row, divider && styles.divider]}
      testID={`practice.problem.${p.id}`}
    >
      <View
        style={[styles.st, styles[p.status]]}
        accessibilityLabel={
          p.status === 'new' ? 'Not tried' : STATUS_LABEL[p.status]
        }
      >
        {p.status === 'solved' ? (
          <Check size={14} color={colors.onPrimary} strokeWidth={2.5} />
        ) : p.status === 'tried' ? (
          <Text style={styles.tilde}>~</Text>
        ) : null}
      </View>
      <View style={styles.texts}>
        <Text variant="cardTitle">{p.title}</Text>
        <Text variant="caption" color="textSecondary">
          {rowMeta(p)}
        </Text>
      </View>
      <Touchable
        onPress={onToggleSave}
        accessibilityRole="button"
        accessibilityLabel="Save for later"
        accessibilityState={{ selected: saved }}
        style={styles.bm}
        testID={`practice.bookmark.${p.id}`}
      >
        <Bookmark
          size={18}
          color={saved ? colors.primary : colors.textSecondary}
          fill={saved ? colors.primary : 'transparent'}
        />
      </Touchable>
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
  },
  st: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 1,
  },
  solved: { backgroundColor: t.colors.success },
  tried: { backgroundColor: t.colors.warningSoft },
  new: { borderWidth: 2, borderColor: t.colors.border },
  tilde: { ...t.typography.captionStrong, color: t.colors.warningText },
  texts: { flex: 1 },
  bm: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
