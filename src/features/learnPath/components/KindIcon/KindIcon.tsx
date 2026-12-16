import React from 'react';
import {
  BookOpen,
  CirclePlay,
  Code,
  FileText,
  ListChecks,
  Lock,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import type { LpKind } from '../../models/learnPath.types';

const ICONS: Record<string, LucideIcon> = {
  video: CirclePlay,
  text: BookOpen,
  pdf: FileText,
  mcq: ListChecks,
  code: Code,
};

const LABELS: Record<string, string> = {
  video: 'Video',
  text: 'Reading',
  pdf: 'PDF',
  mcq: 'Quiz',
  code: 'Code',
};

/** "Video", "Reading", "PDF", "Quiz", "Code" */
export const kindLabel = (kind: LpKind) => LABELS[kind] ?? 'Exercise';

type Props = { kind: LpKind; locked?: boolean };

/** Rounded square with the exercise type's icon (a lock when locked). */
export function KindIcon({ kind, locked }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const Icon = locked ? Lock : ICONS[kind] ?? BookOpen;
  return (
    <View style={[styles.box, locked && styles.locked]}>
      <Icon
        size={18}
        color={locked ? colors.textMuted : colors.secondary}
        strokeWidth={2}
      />
    </View>
  );
}

const useStyles = makeStyles(t => ({
  box: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.secondarySoft,
  },
  locked: { backgroundColor: t.colors.surfaceMuted },
}));
